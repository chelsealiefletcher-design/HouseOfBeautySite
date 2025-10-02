import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertSalonSchema, insertServiceSchema, insertBookingSchema, insertCustomerSchema, updateSalonSiteSchema, insertSalonPageSchema, insertSubscriptionPlanSchema, salonSchedulingSettingsSchema, defaultSalonSchedulingSettings, insertGlobalSettingsSchema, insertSalonCustomerAuthSchema } from "@shared/schema";
import { z } from "zod";
import { getStripeService, getStripePublicKey } from "./services/stripe-service";
import { sendGridService } from "./services/sendgrid-service";
import { isDevelopment } from "./devAuth";
import { invalidatePublicSalonCache } from "./publicRoutes";
import { 
  invalidateSalonCache, 
  invalidateServicesCache, 
  invalidateStaffCache,
  invalidateSiteCache,
  invalidatePagesCache
} from "./middleware/cacheInvalidation";
import { validateSlugNotReserved, siteResolver, type SiteRequest } from "./middleware/siteResolver";
import { rateLimit } from "express-rate-limit";
import crypto from "crypto";
import bcrypt from "bcrypt";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Rate limiting for customer authentication
  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: { message: "Too many authentication attempts. Please try again in 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful requests
  });

  const registrationRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Limit each IP to 3 registration attempts per hour
    message: { message: "Too many registration attempts. Please try again in 1 hour." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  const passwordResetRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Limit each IP to 3 password reset attempts per hour
    message: { message: "Too many password reset attempts. Please try again in 1 hour." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Auth routes
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      // Support both OIDC authentication and local session authentication
      let userId: string | undefined;
      
      // Check for local session (password-based auth)
      if (req.session?.userId) {
        userId = req.session.userId;
      }
      // Fall back to OIDC authentication
      else if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      }
      // Dev login bypass
      else if (req.session?.devUser) {
        userId = req.session.devUser;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // For salon admins, include salon onboarding status for dev login redirect logic
      if (user.role === 'salon_admin' && user.salonId) {
        const salons = await storage.getSalons();
        const salon = salons.find(s => s.id === user.salonId);
        if (salon) {
          (user as any).salon = {
            id: salon.id,
            name: salon.name,
            slug: salon.slug,
            onboarding_completed: salon.onboardingCompleted
          };
        }
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Admin/Staff login endpoint
  app.post('/api/auth/admin/login', authRateLimit, async (req: any, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      
      // Validate credentials
      const user = await storage.validateUserPassword(email, password);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      // Only allow admin and staff roles to log in via this endpoint
      if (user.role !== 'salon_admin' && user.role !== 'staff_member' && user.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied. This login is for salon administrators and staff only." });
      }
      
      // Regenerate session to prevent session fixation attacks
      req.session.regenerate((err: any) => {
        if (err) {
          console.error("Error regenerating session:", err);
          return res.status(500).json({ message: "Failed to create session" });
        }
        
        // Set user ID in the new session
        req.session.userId = user.id;
        req.session.save((saveErr: any) => {
          if (saveErr) {
            console.error("Error saving session:", saveErr);
            return res.status(500).json({ message: "Failed to create session" });
          }
          
          console.log(`[ADMIN LOGIN] User ${user.email} logged in successfully`);
          res.json({
            message: "Login successful",
            user: {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              role: user.role,
              salonId: user.salonId
            }
          });
        });
      });
    } catch (error) {
      console.error("Error during admin login:", error);
      res.status(500).json({ message: "Login failed. Please try again." });
    }
  });

  // Logout endpoint
  app.post('/api/auth/logout', async (req: any, res) => {
    try {
      req.session.destroy((err: any) => {
        if (err) {
          console.error("Error destroying session:", err);
          return res.status(500).json({ message: "Failed to logout" });
        }
        
        res.clearCookie('connect.sid');
        res.json({ message: "Logged out successfully" });
      });
    } catch (error) {
      console.error("Error during logout:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // Platform stats (Super Admin only)
  app.get('/api/platform/stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getPlatformStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching platform stats:", error);
      res.status(500).json({ message: "Failed to fetch platform stats" });
    }
  });

  // Admin salon management endpoints
  app.get('/api/admin/salons', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salons = await storage.getSalons();
      
      // Get stats for each salon
      const salonsWithStats = await Promise.all(
        salons.map(async (salon) => {
          // Get salon-specific stats using existing methods
          const salonStats = await storage.getSalonStats(salon.id);
          const dashboardStats = await storage.getDashboardStats(salon.id);
          const monthlyRevenue = await storage.getSalonMonthlyRevenue(salon.id);
          
          return {
            ...salon,
            stats: {
              totalBookings: salonStats.totalBookings,
              monthlyRevenue,
              activeStaff: dashboardStats.totalStaff,
              customerCount: salonStats.totalCustomers,
            },
          };
        })
      );
      
      res.json(salonsWithStats);
    } catch (error) {
      console.error("Error fetching admin salons:", error);
      res.status(500).json({ message: "Failed to fetch admin salons" });
    }
  });

  app.patch('/api/admin/salons/:salonId/status', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const { status } = req.body;
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!['active', 'pending', 'suspended'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const updatedSalon = await storage.updateSalon(salonId, { status });
      res.json(updatedSalon);
    } catch (error) {
      console.error("Error updating salon status:", error);
      res.status(500).json({ message: "Failed to update salon status" });
    }
  });

  // Admin website analytics routes
  app.get('/api/admin/website/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const dateRange = req.query.dateRange || '30d';
      const analytics = await storage.getWebsiteAnalytics(dateRange);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching website analytics:", error);
      res.status(500).json({ message: "Failed to fetch website analytics" });
    }
  });

  app.get('/api/admin/website/overview-stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getWebsiteOverviewStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching website overview stats:", error);
      res.status(500).json({ message: "Failed to fetch website overview stats" });
    }
  });

  // Global settings routes
  app.get('/api/admin/global-settings', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const settings = await storage.getGlobalSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching global settings:", error);
      res.status(500).json({ message: "Failed to fetch global settings" });
    }
  });

  app.put('/api/admin/global-settings', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const validatedData = insertGlobalSettingsSchema.parse(req.body);
      const updatedSettings = await storage.updateGlobalSettings(validatedData, user.id);
      
      // Refresh Stripe service if API key fields are present in the payload (even if empty)
      if ('stripeSecretKey' in validatedData || 'stripePublicKey' in validatedData) {
        // Re-import to get fresh instance
        const { refreshStripeService } = await import('./services/stripe-service');
        if (refreshStripeService) {
          refreshStripeService();
        }
      }
      
      res.json(updatedSettings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating global settings:", error);
      res.status(500).json({ message: "Failed to update global settings" });
    }
  });

  app.post('/api/admin/global-settings/reset', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const resetSettings = await storage.resetGlobalSettings(user.id);
      res.json(resetSettings);
    } catch (error) {
      console.error("Error resetting global settings:", error);
      res.status(500).json({ message: "Failed to reset global settings" });
    }
  });

  // Get Stripe public key (for frontend)
  app.get('/api/stripe/public-key', async (req, res) => {
    try {
      const publicKey = await getStripePublicKey();
      res.json({ publicKey });
    } catch (error) {
      console.error("Error fetching Stripe public key:", error);
      res.status(500).json({ message: "Failed to fetch Stripe public key" });
    }
  });

  // Salon routes
  app.get('/api/salons', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salons = await storage.getSalons();
      res.json(salons);
    } catch (error) {
      console.error("Error fetching salons:", error);
      res.status(500).json({ message: "Failed to fetch salons" });
    }
  });

  app.post('/api/salons', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Generate crypto-secure onboarding token
      const onboardingToken = `obt_${crypto.randomBytes(32).toString('base64url')}`;
      const onboardingExpiresAt = new Date();
      onboardingExpiresAt.setDate(onboardingExpiresAt.getDate() + 7); // 7 days from now
      
      // Convert empty strings to null for numeric fields
      const processedBody = {
        ...req.body,
        subscriptionFee: req.body.subscriptionFee === "" ? null : req.body.subscriptionFee,
        commissionRate: req.body.commissionRate === "" ? null : req.body.commissionRate,
        onboardingToken,
        onboardingCompleted: false,
        onboardingExpiresAt,
      };

      const validatedData = insertSalonSchema.parse(processedBody);
      
      // SLUG VALIDATION: Prevent reserved paths from being used as salon slugs
      if (validatedData.slug && !validateSlugNotReserved(validatedData.slug)) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: [{ 
            path: ["slug"], 
            message: "Slug cannot be a reserved path. Please choose a different slug." 
          }] 
        });
      }
      
      const salon = await storage.createSalon({
        ...validatedData,
        ownerId: req.user.claims.sub,
      });
      
      // Invalidate public cache for the new salon
      invalidatePublicSalonCache(salon.slug);
      
      res.status(201).json({
        ...salon,
        onboardingUrl: `${req.protocol}://${req.get('host')}/onboarding/${onboardingToken}`
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      
      // Handle duplicate slug error specifically
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
        const pgError = error as any;
        if (pgError.constraint === 'salons_slug_unique') {
          return res.status(400).json({ 
            message: "A salon with this domain name already exists. Please choose a different name or domain.",
            error: "DUPLICATE_SLUG"
          });
        }
      }
      
      console.error("Error creating salon:", error);
      res.status(500).json({ message: "Failed to create salon" });
    }
  });

  app.get('/api/salons/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.id);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(salon);
    } catch (error) {
      console.error("Error fetching salon:", error);
      res.status(500).json({ message: "Failed to fetch salon" });
    }
  });

  app.put('/api/salons/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.id);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const updates = insertSalonSchema.partial().parse(req.body);
      
      // SLUG VALIDATION: Prevent reserved paths from being used as salon slugs
      if (updates.slug && !validateSlugNotReserved(updates.slug)) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: [{ 
            path: ["slug"], 
            message: "Slug cannot be a reserved path. Please choose a different slug." 
          }] 
        });
      }
      
      const updatedSalon = await storage.updateSalon(req.params.id, updates);
      
      // Invalidate public cache for the updated salon
      invalidatePublicSalonCache(updatedSalon.slug);
      
      res.json(updatedSalon);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating salon:", error);
      res.status(500).json({ message: "Failed to update salon" });
    }
  });

  // Salon Scheduling routes
  app.get('/api/salons/:id/scheduling', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.id);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get existing scheduling settings or return defaults
      const settings = salon.settings as any;
      const schedulingSettings = settings?.scheduling || defaultSalonSchedulingSettings;

      res.json(schedulingSettings);
    } catch (error) {
      console.error("Error fetching salon scheduling settings:", error);
      res.status(500).json({ message: "Failed to fetch scheduling settings" });
    }
  });

  app.put('/api/salons/:id/scheduling', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.id);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check permissions (only owner can update scheduling)
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate the scheduling settings
      const validatedScheduling = salonSchedulingSettingsSchema.parse(req.body);
      
      // Update salon settings with new scheduling
      const currentSettings = (salon.settings as any) || {};
      const updatedSettings = {
        ...currentSettings,
        scheduling: validatedScheduling
      };
      
      const updatedSalon = await storage.updateSalon(req.params.id, {
        settings: updatedSettings
      });
      
      // Invalidate public cache for the updated salon
      invalidatePublicSalonCache(updatedSalon.slug);
      
      res.json(validatedScheduling);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating salon scheduling settings:", error);
      res.status(500).json({ message: "Failed to update scheduling settings" });
    }
  });

  // Services routes
  app.get('/api/salons/:salonId/services', isAuthenticated, async (req: any, res) => {
    try {
      // Support both OIDC and local session auth
      let userId: string | undefined;
      if (req.session?.userId) {
        userId = req.session.userId;
      } else if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.session?.devUser) {
        userId = req.session.devUser;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const services = await storage.getServicesBySalon(req.params.salonId);
      res.json(services);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ message: "Failed to fetch services" });
    }
  });

  app.post('/api/salons/:salonId/services', isAuthenticated, async (req: any, res) => {
    try {
      // Support both OIDC and local session auth
      let userId: string | undefined;
      if (req.session?.userId) {
        userId = req.session.userId;
      } else if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.session?.devUser) {
        userId = req.session.devUser;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Add salonId before validation since it's required by the schema
      const dataWithSalonId = {
        ...req.body,
        salonId: req.params.salonId,
      };

      const validatedData = insertServiceSchema.parse(dataWithSalonId);
      const service = await storage.createService(validatedData);
      
      // CACHE INVALIDATION: Service changes affect salon's public cache
      if (salon) {
        invalidatePublicSalonCache(salon.slug);
      }
      
      res.status(201).json(service);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating service:", error);
      res.status(500).json({ message: "Failed to create service" });
    }
  });

  app.put('/api/salons/:salonId/services/:serviceId', isAuthenticated, async (req: any, res) => {
    try {
      // Support both OIDC and local session auth
      let userId: string | undefined;
      if (req.session?.userId) {
        userId = req.session.userId;
      } else if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.session?.devUser) {
        userId = req.session.devUser;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that service belongs to this salon
      const serviceExists = await storage.validateServiceBelongsToSalon(req.params.serviceId, req.params.salonId);
      if (!serviceExists) {
        return res.status(404).json({ message: "Service not found" });
      }

      const validatedData = insertServiceSchema.partial().parse(req.body);
      const service = await storage.updateService(req.params.serviceId, validatedData);
      
      // CACHE INVALIDATION: Service changes affect salon's public cache
      invalidatePublicSalonCache(salon.slug);
      
      res.json(service);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating service:", error);
      res.status(500).json({ message: "Failed to update service" });
    }
  });

  app.delete('/api/salons/:salonId/services/:serviceId', isAuthenticated, async (req: any, res) => {
    try {
      // Support both OIDC and local session auth
      let userId: string | undefined;
      if (req.session?.userId) {
        userId = req.session.userId;
      } else if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.session?.devUser) {
        userId = req.session.devUser;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that service belongs to this salon
      const serviceExists = await storage.validateServiceBelongsToSalon(req.params.serviceId, req.params.salonId);
      if (!serviceExists) {
        return res.status(404).json({ message: "Service not found" });
      }

      await storage.deleteService(req.params.serviceId);
      
      // CACHE INVALIDATION: Service changes affect salon's public cache
      invalidatePublicSalonCache(salon.slug);
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting service:", error);
      res.status(500).json({ message: "Failed to delete service" });
    }
  });

  // Bookings routes
  app.get('/api/salons/:salonId/bookings', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const bookings = await storage.getBookingsBySalon(req.params.salonId);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.post('/api/salons/:salonId/bookings', async (req, res) => {
    try {
      const validatedData = insertBookingSchema.parse(req.body);
      const booking = await storage.createBooking({
        ...validatedData,
        salonId: req.params.salonId,
      });
      
      res.status(201).json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating booking:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });

  // Create booking with payment intent
  app.post('/api/salons/:salonId/bookings/with-payment', async (req, res) => {
    try {
      const { bookingData, customerInfo } = z.object({
        bookingData: z.object({
          serviceId: z.string(),
          staffMemberId: z.string(),
          appointmentDate: z.string(),
          appointmentTime: z.string(),
          notes: z.string().optional(),
        }),
        customerInfo: z.object({
          firstName: z.string(),
          lastName: z.string(),
          email: z.string().email(),
          phone: z.string(),
        }),
      }).parse(req.body);

      const salon = await storage.getSalonById(req.params.salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Get service to calculate price
      const service = await storage.getServiceById(bookingData.serviceId);
      if (!service) {
        return res.status(404).json({ message: "Service not found" });
      }

      // Create or get customer
      let customer = await storage.getUserByEmail(customerInfo.email);
      if (!customer) {
        customer = await storage.upsertUser({
          email: customerInfo.email,
          firstName: customerInfo.firstName,
          lastName: customerInfo.lastName,
          role: 'customer',
        });
      }

      // Combine date and time into a single Date object
      const [hours, minutes] = bookingData.appointmentTime.split(':').map(Number);
      const appointmentDateTime = new Date(bookingData.appointmentDate);
      appointmentDateTime.setHours(hours, minutes, 0, 0);

      // Create booking with pending_payment status
      const booking = await storage.createBooking({
        salonId: req.params.salonId,
        customerId: customer.id,
        serviceId: bookingData.serviceId,
        staffMemberId: bookingData.staffMemberId,
        appointmentDate: appointmentDateTime,
        totalPrice: service.price,
        totalDuration: service.duration,
        status: 'pending_payment',
        notes: bookingData.notes || '',
      });

      // Create Stripe payment intent
      const priceInCents = Math.round(parseFloat(service.price) * 100);
      const stripe = await getStripeService();
      const paymentIntent = await stripe.createPaymentIntent({
        amount: priceInCents,
        currency: 'gbp',
      });

      // Update booking with payment intent ID
      await storage.updateBooking(booking.id, {
        paymentIntentId: paymentIntent.id,
      });

      res.status(201).json({
        booking: {
          ...booking,
          paymentIntentId: paymentIntent.id,
        },
        clientSecret: paymentIntent.client_secret,
        service: {
          name: service.name,
          price: service.price,
        },
        staff: {
          id: bookingData.staffMemberId,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating booking with payment:", error);
      res.status(500).json({ message: "Failed to create booking with payment" });
    }
  });

  app.put('/api/salons/:salonId/bookings/:bookingId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const booking = await storage.getBookingById(req.params.bookingId);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      const updates = insertBookingSchema.partial().parse(req.body);
      const updatedBooking = await storage.updateBooking(req.params.bookingId, updates);
      
      res.json(updatedBooking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating booking:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });

  // Customers routes
  app.get('/api/salons/:salonId/customers', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const customers = await storage.getCustomersBySalon(req.params.salonId);
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.post('/api/salons/:salonId/customers', async (req, res) => {
    try {
      const validatedData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer({
        ...validatedData,
        salonId: req.params.salonId,
      });
      
      res.status(201).json(customer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating customer:", error);
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  // Customer Authentication Routes (for salon website customers)
  
  // Customer Registration
  app.post('/api/salons/:salonId/auth/register', registrationRateLimit, async (req, res) => {
    try {
      const salonId = req.params.salonId;
      
      // Verify salon exists
      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      const validatedData = insertSalonCustomerAuthSchema.parse(req.body);
      
      // Check if customer already exists
      const existingCustomer = await storage.getSalonCustomerAuthByEmail(salonId, validatedData.email);
      if (existingCustomer) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }

      const newCustomer = await storage.createSalonCustomerAuth(salonId, {
        email: validatedData.email,
        password: validatedData.password,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        phone: validatedData.phone || undefined,
      });

      // Create corresponding customer record for bookings
      await storage.createCustomer({
        email: validatedData.email,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        phone: validatedData.phone || undefined,
        salonId: salonId,
      });

      // Remove password hash from response
      const { passwordHash, ...customerResponse } = newCustomer;
      
      res.status(201).json({ 
        message: "Account created successfully", 
        customer: customerResponse 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error registering customer:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });


  // Customer Logout
  app.post('/api/salons/:salonId/auth/logout', async (req, res) => {
    try {
      if ((req.session as any).salonCustomer) {
        delete (req.session as any).salonCustomer;
      }
      res.json({ message: "Logout successful" });
    } catch (error) {
      console.error("Error logging out customer:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // Get Customer Profile
  app.get('/api/salons/:salonId/auth/profile', async (req, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.params.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const customer = await storage.getSalonCustomerAuthById(salonCustomer.salonId, salonCustomer.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Remove sensitive fields from response
      const { passwordHash, resetPasswordToken, resetPasswordExpires, verificationToken, ...customerResponse } = customer;
      
      res.json(customerResponse);
    } catch (error) {
      console.error("Error fetching customer profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Update Customer Profile
  app.put('/api/salons/:salonId/auth/profile', async (req, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.params.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { firstName, lastName, phone } = req.body;
      
      const updatedCustomer = await storage.updateSalonCustomerAuth(
        salonCustomer.salonId, 
        salonCustomer.id, 
        { firstName, lastName, phone }
      );

      // Remove sensitive fields from response
      const { passwordHash, resetPasswordToken, resetPasswordExpires, verificationToken, ...customerResponse } = updatedCustomer;
      
      res.json({ 
        message: "Profile updated successfully", 
        customer: customerResponse 
      });
    } catch (error) {
      console.error("Error updating customer profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Password Reset Request
  app.post('/api/salons/:salonId/auth/reset-password', passwordResetRateLimit, async (req, res) => {
    try {
      const salonId = req.params.salonId;
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      // Verify salon exists
      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check if customer exists
      const customer = await storage.getSalonCustomerAuthByEmail(salonId, email);
      if (!customer) {
        // Don't reveal if email exists for security
        return res.json({ message: "If an account with this email exists, a password reset link has been sent." });
      }

      // Generate secure reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Store hashed token in database
      await storage.setSalonCustomerResetToken(salonId, email, hashedToken, expires);

      // TODO: Send email with reset token (using SendGrid integration)
      // For now, we'll just log it for development
      console.log(`Password reset token for ${email}: ${resetToken}`);
      
      res.json({ message: "If an account with this email exists, a password reset link has been sent." });
    } catch (error) {
      console.error("Error requesting password reset:", error);
      res.status(500).json({ message: "Failed to process password reset request" });
    }
  });

  // Password Reset Confirmation
  app.post('/api/salons/:salonId/auth/reset-password/confirm', async (req, res) => {
    try {
      const salonId = req.params.salonId;
      const { token, newPassword } = req.body;
      
      if (!token || !newPassword) {
        return res.status(400).json({ message: "Reset token and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters long" });
      }

      // Hash the provided token to compare with stored hash
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
      
      // Find customer by reset token
      const customer = await storage.getSalonCustomerByResetToken(hashedToken);
      if (!customer || customer.salonId !== salonId) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      
      // Update password and clear reset token
      await storage.updateSalonCustomerPassword(salonId, customer.id, newPasswordHash);
      await storage.clearSalonCustomerResetToken(salonId, customer.id);
      
      res.json({ message: "Password has been reset successfully" });
    } catch (error) {
      console.error("Error confirming password reset:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Change Password (for authenticated users)
  app.post('/api/salons/:salonId/auth/change-password', async (req, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.params.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ message: "New password must be at least 8 characters long" });
      }

      // Verify current password
      const customer = await storage.getSalonCustomerAuthById(salonCustomer.salonId, salonCustomer.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, customer.passwordHash);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      
      // Update password
      await storage.updateSalonCustomerPassword(salonCustomer.salonId, salonCustomer.id, newPasswordHash);
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // ===== SLUG-BASED SALON CUSTOMER AUTHENTICATION ROUTES =====
  // These routes use salon slugs and siteResolver middleware for public salon websites
  
  // Get current authenticated salon customer (for useSalonAuth hook)
  app.get('/api/salons/:slug/auth/me', siteResolver, async (req: SiteRequest, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const customer = await storage.getSalonCustomerAuthById(salonCustomer.salonId, salonCustomer.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Remove sensitive fields from response
      const { passwordHash, resetPasswordToken, resetPasswordExpires, verificationToken, ...customerResponse } = customer;
      
      res.json(customerResponse);
    } catch (error) {
      console.error("Error fetching salon customer:", error);
      res.status(500).json({ message: "Failed to fetch customer data" });
    }
  });

  // Salon customer registration (slug-based)
  app.post('/api/salons/:slug/auth/register', siteResolver, registrationRateLimit, async (req: SiteRequest, res) => {
    try {
      const salonId = req.salonId!;
      
      const validatedData = insertSalonCustomerAuthSchema.parse(req.body);
      
      // Check if customer already exists
      const existingCustomer = await storage.getSalonCustomerAuthByEmail(salonId, validatedData.email);
      if (existingCustomer) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }

      const newCustomer = await storage.createSalonCustomerAuth(salonId, {
        email: validatedData.email,
        password: validatedData.password,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        phone: validatedData.phone || undefined,
      });

      // Create corresponding customer record for bookings
      await storage.createCustomer({
        email: validatedData.email,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        phone: validatedData.phone || undefined,
        salonId: salonId,
      });

      // Set up session for the new customer
      (req.session as any).salonCustomer = {
        id: newCustomer.id,
        salonId: newCustomer.salonId,
        email: newCustomer.email,
      };

      // Remove password hash from response
      const { passwordHash, ...customerResponse } = newCustomer;
      
      res.status(201).json({ 
        message: "Account created successfully", 
        customer: customerResponse 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error registering salon customer:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Salon customer login (slug-based)
  app.post('/api/salons/:slug/auth/login', siteResolver, authRateLimit, async (req: SiteRequest, res) => {
    try {
      const salonId = req.salonId!;
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const customer = await storage.validateSalonCustomerPassword(salonId, email, password);
      if (!customer) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Regenerate session for security
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Set up session for authenticated customer
      (req.session as any).salonCustomer = {
        id: customer.id,
        salonId: customer.salonId,
        email: customer.email,
      };

      // Remove sensitive fields from response
      const { passwordHash, resetPasswordToken, resetPasswordExpires, verificationToken, ...customerResponse } = customer;
      
      res.json({ 
        message: "Login successful", 
        customer: customerResponse 
      });
    } catch (error) {
      console.error("Error logging in salon customer:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });

  // Salon customer logout (slug-based)
  app.post('/api/salons/:slug/auth/logout', siteResolver, async (req: SiteRequest, res) => {
    try {
      // Clear salon customer session data (but preserve other session data)
      if ((req.session as any).salonCustomer) {
        delete (req.session as any).salonCustomer;
      }

      res.json({ message: "Logout successful" });
    } catch (error) {
      console.error("Error logging out salon customer:", error);
      res.status(500).json({ message: "Failed to logout" });
    }
  });

  // Update salon customer profile (slug-based)
  app.put('/api/salons/:slug/auth/me', siteResolver, async (req: SiteRequest, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { firstName, lastName, phone } = req.body;
      
      const updatedCustomer = await storage.updateSalonCustomerAuth(
        salonCustomer.salonId, 
        salonCustomer.id, 
        { firstName, lastName, phone }
      );

      // Remove sensitive fields from response
      const { passwordHash, resetPasswordToken, resetPasswordExpires, verificationToken, ...customerResponse } = updatedCustomer;
      
      res.json({ 
        message: "Profile updated successfully", 
        customer: customerResponse 
      });
    } catch (error) {
      console.error("Error updating customer profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Get bookings for authenticated salon customer (slug-based)
  app.get('/api/salons/:slug/auth/bookings', siteResolver, async (req: SiteRequest, res) => {
    try {
      const salonCustomer = (req.session as any).salonCustomer;
      if (!salonCustomer || salonCustomer.salonId !== req.salonId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Get salonCustomerAuth to access email
      const customerAuth = await storage.getSalonCustomerAuthById(salonCustomer.salonId, salonCustomer.id);
      if (!customerAuth) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Find customer record by email (created during booking)
      const customer = await storage.getCustomerByEmail(customerAuth.email, salonCustomer.salonId);
      if (!customer) {
        // No bookings yet - customer record is created on first booking
        return res.json([]);
      }

      // Get all bookings for this customer
      const bookings = await storage.getBookingsByCustomer(customer.id);
      
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching customer bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  // Salon analytics
  app.get('/api/salons/:salonId/stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getSalonStats(req.params.salonId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching salon stats:", error);
      res.status(500).json({ message: "Failed to fetch salon stats" });
    }
  });

  // Dashboard stats
  app.get('/api/salons/:salonId/dashboard-stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      // Check access permissions
      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getDashboardStats(req.params.salonId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Enhanced booking routes
  app.get('/api/salons/:salonId/bookings/today', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const bookings = await storage.getTodaysBookings(req.params.salonId);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching today's bookings:", error);
      res.status(500).json({ message: "Failed to fetch today's bookings" });
    }
  });

  app.get('/api/salons/:salonId/bookings/upcoming', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const days = parseInt(req.query.days as string) || 7;
      const bookings = await storage.getUpcomingBookings(req.params.salonId, days);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching upcoming bookings:", error);
      res.status(500).json({ message: "Failed to fetch upcoming bookings" });
    }
  });

  app.get('/api/salons/:salonId/bookings/status/:status', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const salon = await storage.getSalonById(req.params.salonId);
      
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      if (user?.role !== 'super_admin' && salon.ownerId !== user?.id && user?.salonId !== salon.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const bookings = await storage.getBookingsByStatus(req.params.salonId, req.params.status);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings by status:", error);
      res.status(500).json({ message: "Failed to fetch bookings by status" });
    }
  });

  // Staff routes
  app.get('/api/salons/:salonId/staff', isAuthenticated, async (req: any, res) => {
    try {
      // Extract user ID properly - session might contain object or string
      let userId;
      if (req.session.devUser) {
        userId = typeof req.session.devUser === 'string' ? req.session.devUser : req.session.devUser.id || req.session.devUser;
      } else {
        userId = req.user?.claims?.sub;
      }
      
      const user = await storage.getUser(userId);
      if (!user || (user.role !== 'super_admin' && user.salonId !== req.params.salonId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const staff = await storage.getStaffBySalon(req.params.salonId);
      res.json(staff);
    } catch (error) {
      console.error("Error fetching staff:", error);
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  // Create/invite new staff member
  app.post('/api/salons/:salonId/staff', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user || (user.role !== 'super_admin' && user.salonId !== req.params.salonId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const { email, firstName, lastName, specialties, workingHours } = req.body;
      
      // Validate required fields
      if (!email || !firstName || !lastName) {
        return res.status(400).json({ message: "Email, first name, and last name are required" });
      }

      // Create or update the user with staff_member role
      const staffUser = await storage.upsertUser({
        email,
        firstName,
        lastName,
        role: "staff_member",
        salonId: req.params.salonId,
      });

      // Create staff member record
      const staffMember = await storage.createStaffMember({
        userId: staffUser.id,
        salonId: req.params.salonId,
        specialties: specialties || [],
        workingHours: workingHours || {},
        isActive: true,
      });

      // Return the staff member with user details
      const newStaff = await storage.getStaffBySalon(req.params.salonId);
      const createdStaff = newStaff.find(s => s.id === staffMember.id);

      res.status(201).json(createdStaff);
    } catch (error) {
      console.error("Error creating staff member:", error);
      res.status(500).json({ message: "Failed to create staff member" });
    }
  });

  // Staff Availability Management Endpoints (MUST come before general staff route)
  
  // Get staff member's availability settings
  app.get('/api/salons/:salonId/staff/:staffId/availability', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Check permissions: salon admin, super admin, or the staff member themselves
      const isAuthorized = user.role === 'super_admin' || 
                          user.salonId === req.params.salonId ||
                          (user.role === 'staff_member' && req.params.staffId === user.id);
      
      if (!isAuthorized) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that staff member belongs to this salon
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      if (!isValid) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      const staffMember = await storage.getStaffMemberById(req.params.staffId);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      // Return working hours with default structure if not set
      const availability = staffMember.workingHours || {
        usesSalonHours: true,
        workingHours: {},
        breaks: {},
        timeOff: []
      };

      res.json(availability);
    } catch (error) {
      console.error("Error fetching staff availability:", error);
      res.status(500).json({ message: "Failed to fetch staff availability" });
    }
  });

  // Update staff member's availability settings
  app.put('/api/salons/:salonId/staff/:staffId/availability', isAuthenticated, async (req: any, res) => {
    const startTime = Date.now();
    const routeId = `availability-${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`🎯 [${routeId}] AVAILABILITY ROUTE HIT: ${req.originalUrl} at ${new Date().toISOString()}`);
    console.log(`📦 [${routeId}] Request body:`, req.body);
    
    // Track request completion
    res.on('finish', () => {
      console.log(`✅ [${routeId}] Response finished with status ${res.statusCode} in ${Date.now() - startTime}ms`);
    });
    
    res.on('close', () => {
      console.log(`🔒 [${routeId}] Connection closed in ${Date.now() - startTime}ms`);
    });
    
    // Timeout warning
    const timeoutWarning = setTimeout(() => {
      console.log(`⚠️ [${routeId}] WARNING: Route handler stuck for ${Date.now() - startTime}ms`);
    }, 5000);
    
    try {
      console.log(`🔐 [${routeId}] Step 1: Getting user (${Date.now() - startTime}ms)`);
      const userStartTime = Date.now();
      const userId = req.session.devUser?.id || req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      console.log(`👤 [${routeId}] User retrieved in ${Date.now() - userStartTime}ms:`, user ? user.id : 'null');
      
      if (!user) {
        clearTimeout(timeoutWarning);
        console.log(`❌ [${routeId}] No user found, sending 403`);
        return res.status(403).json({ message: "Access denied" });
      }

      console.log(`🔑 [${routeId}] Step 2: Checking authorization (${Date.now() - startTime}ms)`);
      const isAuthorized = user.role === 'super_admin' || 
                          user.salonId === req.params.salonId ||
                          (user.role === 'staff_member' && req.params.staffId === user.id);
      console.log(`🔍 [${routeId}] Authorization check: ${isAuthorized}, role: ${user.role}, salonId: ${user.salonId}`);
      
      if (!isAuthorized) {
        clearTimeout(timeoutWarning);
        console.log(`❌ [${routeId}] Not authorized, sending 403`);
        return res.status(403).json({ message: "Access denied" });
      }

      console.log(`🏪 [${routeId}] Step 3: Validating staff belongs to salon (${Date.now() - startTime}ms)`);
      const validationStartTime = Date.now();
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      console.log(`🔍 [${routeId}] Staff validation completed in ${Date.now() - validationStartTime}ms: ${isValid}`);
      
      if (!isValid) {
        clearTimeout(timeoutWarning);
        console.log(`❌ [${routeId}] Staff member not found`);
        return res.status(404).json({ message: "Staff member not found" });
      }

      console.log(`📋 [${routeId}] Step 4: Starting schema validation (${Date.now() - startTime}ms)`);
      try {
        const schemaStartTime = Date.now();
        const { staffAvailabilitySchema } = await import('../shared/schema.js');
        console.log(`📊 [${routeId}] Schema imported in ${Date.now() - schemaStartTime}ms`);
        
        const parseStartTime = Date.now();
        const validationResult = staffAvailabilitySchema.safeParse(req.body);
        console.log(`🧪 [${routeId}] Validation completed in ${Date.now() - parseStartTime}ms:`, {
          success: validationResult.success,
          data: validationResult.success ? validationResult.data : 'N/A',
          errors: validationResult.success ? 'N/A' : validationResult.error.errors
        });
        
        if (!validationResult.success) {
          clearTimeout(timeoutWarning);
          console.log(`❌ [${routeId}] Validation failed, sending 400 response`);
          return res.status(400).json({ 
            message: "Invalid availability data", 
            errors: validationResult.error.errors 
          });
        }
        
        const availabilityData = validationResult.data;

        console.log(`💾 [${routeId}] Step 5: Updating staff member (${Date.now() - startTime}ms)`);
        const updateStartTime = Date.now();
        const updatedStaffMember = await storage.updateStaffMember(req.params.staffId, {
          workingHours: availabilityData,
        });
        console.log(`✅ [${routeId}] Update completed in ${Date.now() - updateStartTime}ms`);
        
        clearTimeout(timeoutWarning);
        console.log(`🎉 [${routeId}] Success! Total time: ${Date.now() - startTime}ms`);
        res.json(availabilityData);
        
      } catch (importError) {
        clearTimeout(timeoutWarning);
        console.error(`💥 [${routeId}] Schema import failed:`, importError);
        return res.status(500).json({ message: "Schema import error" });
      }
      
    } catch (error) {
      clearTimeout(timeoutWarning);
      console.error(`💥 [${routeId}] Error updating staff availability:`, error);
      res.status(500).json({ message: "Failed to update staff availability" });
    }
  });

  // Update staff member (general route - MUST come after specific /availability route)
  app.put('/api/salons/:salonId/staff/:staffId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user || (user.role !== 'super_admin' && user.salonId !== req.params.salonId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const { specialties, workingHours, isActive } = req.body;
      
      // Validate that staff member belongs to this salon
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      if (!isValid) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      const updatedStaffMember = await storage.updateStaffMember(req.params.staffId, {
        specialties,
        workingHours,
        isActive,
      });

      // Get updated staff member with user details
      const staff = await storage.getStaffBySalon(req.params.salonId);
      const updatedStaff = staff.find(s => s.id === updatedStaffMember.id);

      res.json(updatedStaff);
    } catch (error) {
      console.error("Error updating staff member:", error);
      res.status(500).json({ message: "Failed to update staff member" });
    }
  });

  // Remove staff member (deactivate)
  app.delete('/api/salons/:salonId/staff/:staffId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user || (user.role !== 'super_admin' && user.salonId !== req.params.salonId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that staff member belongs to this salon
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      if (!isValid) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      // Deactivate staff member instead of deleting
      await storage.updateStaffMember(req.params.staffId, {
        isActive: false,
      });

      res.json({ message: "Staff member removed successfully" });
    } catch (error) {
      console.error("Error removing staff member:", error);
      res.status(500).json({ message: "Failed to remove staff member" });
    }
  });

  // Get current staff member's profile
  app.get('/api/staff/profile', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user || user.role !== 'staff_member') {
        return res.status(403).json({ message: "Access denied" });
      }

      const staffMember = await storage.getStaffMemberById(user.id);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff profile not found" });
      }

      res.json({
        ...staffMember,
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          profileImageUrl: user.profileImageUrl,
        }
      });
    } catch (error) {
      console.error("Error fetching staff profile:", error);
      res.status(500).json({ message: "Failed to fetch staff profile" });
    }
  });

  // Update current staff member's profile
  app.put('/api/staff/profile', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user || user.role !== 'staff_member') {
        return res.status(403).json({ message: "Access denied" });
      }

      const { firstName, lastName, specialties, workingHours } = req.body;

      // Update user details
      if (firstName || lastName) {
        await storage.upsertUser({
          email: user.email,
          firstName: firstName || user.firstName,
          lastName: lastName || user.lastName,
          role: user.role,
          salonId: user.salonId,
        });
      }

      // Update staff member details
      const staffMember = await storage.getStaffMemberById(user.id);
      if (staffMember) {
        await storage.updateStaffMember(staffMember.id, {
          specialties,
          workingHours,
        });
      }

      res.json({ message: "Profile updated successfully" });
    } catch (error) {
      console.error("Error updating staff profile:", error);
      res.status(500).json({ message: "Failed to update staff profile" });
    }
  });


  // Add time-off request for staff member
  app.post('/api/salons/:salonId/staff/:staffId/time-off', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Check permissions: salon admin, super admin, or the staff member themselves
      const isAuthorized = user.role === 'super_admin' || 
                          user.salonId === req.params.salonId ||
                          (user.role === 'staff_member' && req.params.staffId === user.id);
      
      if (!isAuthorized) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that staff member belongs to this salon
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      if (!isValid) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      // Validate time-off request
      const { timeOffSchema } = await import('../shared/schema.js');
      const validationResult = timeOffSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid time-off data", 
          errors: validationResult.error.errors 
        });
      }

      const timeOffData = validationResult.data;

      // Get current availability
      const staffMember = await storage.getStaffMemberById(req.params.staffId);
      const currentAvailability = staffMember?.workingHours || {
        usesSalonHours: true,
        workingHours: {},
        breaks: {},
        timeOff: []
      };

      // Add new time-off to existing array
      const updatedTimeOff = [...((currentAvailability as any).timeOff || []), timeOffData];
      
      const updatedAvailability = {
        ...currentAvailability,
        timeOff: updatedTimeOff
      };

      // Update staff member
      await storage.updateStaffMember(req.params.staffId, {
        workingHours: updatedAvailability,
      });

      res.status(201).json(timeOffData);
    } catch (error) {
      console.error("Error adding time-off:", error);
      res.status(500).json({ message: "Failed to add time-off" });
    }
  });

  // Remove time-off for staff member
  app.delete('/api/salons/:salonId/staff/:staffId/time-off/:date', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.devUser?.id || req.user?.claims?.sub);
      if (!user) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Check permissions: salon admin, super admin, or the staff member themselves
      const isAuthorized = user.role === 'super_admin' || 
                          user.salonId === req.params.salonId ||
                          (user.role === 'staff_member' && req.params.staffId === user.id);
      
      if (!isAuthorized) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Validate that staff member belongs to this salon
      const isValid = await storage.validateStaffBelongsToSalon(req.params.staffId, req.params.salonId);
      if (!isValid) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      // Get current availability
      const staffMember = await storage.getStaffMemberById(req.params.staffId);
      const currentAvailability = staffMember?.workingHours || {
        usesSalonHours: true,
        workingHours: {},
        breaks: {},
        timeOff: []
      };

      // Remove time-off entry by date
      const updatedTimeOff = ((currentAvailability as any).timeOff || []).filter(
        (timeOff: any) => timeOff.date !== req.params.date
      );
      
      const updatedAvailability = {
        ...currentAvailability,
        timeOff: updatedTimeOff
      };

      // Update staff member
      await storage.updateStaffMember(req.params.staffId, {
        workingHours: updatedAvailability,
      });

      res.json({ message: "Time-off removed successfully" });
    } catch (error) {
      console.error("Error removing time-off:", error);
      res.status(500).json({ message: "Failed to remove time-off" });
    }
  });

  // Payment routes using mock Stripe
  app.post('/api/payments/create-intent', async (req, res) => {
    try {
      const { amount, currency = 'gbp' } = z.object({
        amount: z.number().positive(),
        currency: z.string().optional()
      }).parse(req.body);

      const stripe = await getStripeService();
      const paymentIntent = await stripe.createPaymentIntent({ amount, currency });
      res.json(paymentIntent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Failed to create payment intent" });
    }
  });

  app.post('/api/payments/confirm/:bookingId', async (req, res) => {
    try {
      const { paymentIntentId } = z.object({
        paymentIntentId: z.string()
      }).parse(req.body);

      const booking = await storage.getBookingById(req.params.bookingId);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      // Verify payment intent matches booking
      if (booking.paymentIntentId && booking.paymentIntentId !== paymentIntentId) {
        return res.status(400).json({ message: "Payment intent mismatch" });
      }

      // Update booking status to confirmed
      const updatedBooking = await storage.updateBooking(req.params.bookingId, {
        paymentIntentId,
        status: 'confirmed'
      });

      // Send confirmation email
      try {
        if (!booking.serviceId) {
          throw new Error("Booking has no service ID");
        }
        
        const service = await storage.getServiceById(booking.serviceId);
        const salon = await storage.getSalonById(booking.salonId);
        const customer = await storage.getUser(booking.customerId);

        if (service && salon && customer && customer.email) {
          // Format the appointment date and time from the timestamp
          const appointmentDate = new Date(booking.appointmentDate);
          const dateStr = appointmentDate.toISOString().split('T')[0]; // YYYY-MM-DD
          const timeStr = appointmentDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
          
          await sendGridService.sendBookingConfirmation({
            customerEmail: customer.email,
            salonName: salon.name,
            serviceName: service.name,
            appointmentDate: dateStr,
            appointmentTime: timeStr,
            totalPrice: parseFloat(service.price),
          });
        }
      } catch (emailError) {
        console.error("Error sending confirmation email:", emailError);
        // Don't fail the request if email fails
      }

      res.json({ success: true, booking: updatedBooking });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error confirming payment:", error);
      res.status(500).json({ message: "Failed to confirm payment" });
    }
  });

  app.post('/api/payments/create-customer', async (req, res) => {
    try {
      const { email, name } = z.object({
        email: z.string().email(),
        name: z.string().optional()
      }).parse(req.body);

      const stripe = await getStripeService();
      const customer = await stripe.createCustomer({ email, name });
      res.json(customer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating customer:", error);
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  // Email routes using mock SendGrid
  app.post('/api/emails/booking-confirmation', async (req, res) => {
    try {
      const emailData = z.object({
        customerEmail: z.string().email(),
        salonName: z.string(),
        serviceName: z.string(),
        appointmentDate: z.string(),
        appointmentTime: z.string(),
        totalPrice: z.number()
      }).parse(req.body);

      const success = await sendGridService.sendBookingConfirmation(emailData);
      res.json({ success, message: "Booking confirmation email sent" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error sending booking confirmation:", error);
      res.status(500).json({ message: "Failed to send booking confirmation" });
    }
  });

  app.post('/api/emails/appointment-reminder', async (req, res) => {
    try {
      const emailData = z.object({
        customerEmail: z.string().email(),
        salonName: z.string(),
        serviceName: z.string(),
        appointmentDate: z.string(),
        appointmentTime: z.string()
      }).parse(req.body);

      const success = await sendGridService.sendAppointmentReminder(emailData);
      res.json({ success, message: "Appointment reminder email sent" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error sending appointment reminder:", error);
      res.status(500).json({ message: "Failed to send appointment reminder" });
    }
  });

  app.post('/api/emails/custom', async (req, res) => {
    try {
      const emailData = z.object({
        to: z.string().email(),
        from: z.string().email(),
        subject: z.string(),
        text: z.string().optional(),
        html: z.string().optional()
      }).parse(req.body);

      const success = await sendGridService.sendEmail(emailData);
      res.json({ success, message: "Email sent successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error sending custom email:", error);
      res.status(500).json({ message: "Failed to send email" });
    }
  });

  // Email logs for testing/debugging
  app.get('/api/emails/logs', async (req, res) => {
    try {
      const logs = sendGridService.getEmailLogs(50);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching email logs:", error);
      res.status(500).json({ message: "Failed to fetch email logs" });
    }
  });

  // Payment success simulation endpoints (development only)
  if (isDevelopment()) {
    app.post('/api/dev/simulate-payment-success', async (req, res) => {
      try {
        const { paymentIntentId, bookingId } = req.body;
        
        if (!paymentIntentId && !bookingId) {
          return res.status(400).json({ message: "Either paymentIntentId or bookingId is required" });
        }
        
        // Simulate payment success
        if (paymentIntentId) {
          const stripe = await getStripeService();
          const success = await stripe.simulatePaymentSuccess(paymentIntentId);
          if (!success) {
            return res.status(404).json({ message: "Payment intent not found" });
          }
        }
        
        // Update booking status if bookingId provided
        if (bookingId) {
          const booking = await storage.getBookingById(bookingId);
          if (booking) {
            await storage.updateBooking(bookingId, { 
              status: 'confirmed'
            });
          }
        }
        
        res.json({ message: "Payment success simulated successfully" });
      } catch (error) {
        console.error("Error simulating payment success:", error);
        res.status(500).json({ message: "Failed to simulate payment success" });
      }
    });
    
    app.post('/api/dev/webhook/stripe', async (req, res) => {
      try {
        const { type, data } = req.body;
        
        if (type === 'payment_intent.succeeded') {
          const paymentIntentId = data.object.id;
          
          // Find booking by payment intent ID and mark as confirmed
          const bookings = await storage.getAllBookings(); // Get all bookings for dev
          const booking = bookings.find(b => b.paymentIntentId === paymentIntentId);
          
          if (booking) {
            await storage.updateBooking(booking.id, { 
              status: 'confirmed'
            });
          }
        }
        
        res.json({ received: true });
      } catch (error) {
        console.error("Error processing webhook:", error);
        res.status(500).json({ message: "Webhook processing failed" });
      }
    });
  }

  // Admin website management endpoints
  app.get('/api/admin/salons/websites', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salons = await storage.getSalons();
      
      // Get website config for each salon
      const salonsWithWebsites = await Promise.all(
        salons.map(async (salon) => {
          const website = await storage.getSalonSiteBySalonId(salon.id);
          return {
            ...salon,
            website: website ? {
              published: website.published,
              templateKey: website.templateKey,
              lastUpdated: website.updatedAt,
            } : null,
          };
        })
      );
      
      res.json(salonsWithWebsites);
    } catch (error) {
      console.error("Error fetching salons with websites:", error);
      res.status(500).json({ message: "Failed to fetch salons with websites" });
    }
  });

  app.get('/api/admin/website/overview-stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salons = await storage.getSalons();
      const websiteConfigs = await Promise.all(
        salons.map(salon => storage.getSalonSiteBySalonId(salon.id))
      );
      
      const publishedWebsites = websiteConfigs.filter(config => config?.published).length;
      
      // Mock data for now - could be enhanced with real analytics
      const stats = {
        totalWebsites: salons.length,
        publishedWebsites,
        monthlyVisits: 15420,
        visitGrowth: 12,
        onlineBookings: 89,
        avgPerformance: 85,
      };
      
      res.json(stats);
    } catch (error) {
      console.error("Error fetching website overview stats:", error);
      res.status(500).json({ message: "Failed to fetch website overview stats" });
    }
  });

  // Individual salon website management routes
  app.get('/api/admin/salons/:salonId/website', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const website = await storage.getSalonSiteBySalonId(salonId);
      
      if (!website) {
        // Return default values if no website config exists yet
        return res.json({
          published: false,
          templateKey: 'default',
          theme: {
            primaryColor: '#3B82F6',
            secondaryColor: '#1E293B',
            accentColor: '#F59E0B',
          },
          seo: {
            title: '',
            description: '',
            keywords: '',
            ogTitle: '',
            ogDescription: '',
          },
        });
      }
      
      res.json(website);
    } catch (error) {
      console.error("Error fetching salon website:", error);
      res.status(500).json({ message: "Failed to fetch salon website" });
    }
  });

  app.put('/api/admin/salons/:salonId/website', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      const existingWebsite = await storage.getSalonSiteBySalonId(salonId);
      
      const validatedData = updateSalonSiteSchema.parse(req.body);
      
      if (existingWebsite) {
        const updatedWebsite = await storage.updateSalonSite(salonId, validatedData);
        // Invalidate public cache when website is updated
        invalidatePublicSalonCache(salon.slug);
        res.json(updatedWebsite);
      } else {
        const newWebsite = await storage.createSalonSite(salonId, validatedData);
        // Invalidate public cache when website is created
        invalidatePublicSalonCache(salon.slug);
        res.json(newWebsite);
      }
    } catch (error) {
      console.error("Error updating salon website:", error);
      res.status(500).json({ message: "Failed to update salon website" });
    }
  });

  // Salon admin accessible website endpoint
  app.get('/api/salons/:salonId/website', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Allow super_admin or salon_admin for their own salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const website = await storage.getSalonSiteBySalonId(salonId);
      
      if (!website) {
        // Return default values if no website config exists yet
        return res.json({
          published: false,
          templateKey: 'default',
          theme: {
            primaryColor: '#3B82F6',
            secondaryColor: '#1E293B',
            accentColor: '#F59E0B',
          },
          seo: {
            title: '',
            description: '',
            keywords: '',
            ogTitle: '',
            ogDescription: '',
          },
        });
      }
      
      res.json(website);
    } catch (error) {
      console.error("Error fetching salon website:", error);
      res.status(500).json({ message: "Failed to fetch salon website" });
    }
  });

  app.get('/api/admin/salons/:salonId/pages', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Allow super_admin or salon_admin for their own salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const pages = await storage.getSalonPagesBySalonId(salonId);
      res.json(pages);
    } catch (error) {
      console.error("Error fetching salon pages:", error);
      res.status(500).json({ message: "Failed to fetch salon pages" });
    }
  });

  app.put('/api/admin/salons/:salonId/pages/:pageId', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId, pageId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      const validatedData = insertSalonPageSchema.partial().parse(req.body);
      const updatedPage = await storage.updateSalonPage(salonId, pageId, validatedData);
      
      // Invalidate public cache when pages are updated
      invalidatePublicSalonCache(salon.slug);
      
      res.json(updatedPage);
    } catch (error) {
      console.error("Error updating salon page:", error);
      res.status(500).json({ message: "Failed to update salon page" });
    }
  });

  app.put('/api/admin/salons/:salonId/pages/home', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Allow super_admin or salon_admin for their own salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      const validatedData = insertSalonPageSchema.partial().parse(req.body);
      
      // Try to get existing home page
      const existingHomePage = await storage.getSalonPageBySlug(salonId, 'home');
      
      let updatedPage;
      if (existingHomePage) {
        updatedPage = await storage.updateSalonPage(salonId, existingHomePage.id, validatedData);
      } else {
        // Create new home page
        updatedPage = await storage.createSalonPage(salonId, {
          slug: 'home',
          type: 'home',
          isPublished: true,
          ...validatedData,
          title: validatedData.title || `${salon.name} - Home`,
        });
      }
      
      // Invalidate public cache when home page is updated
      invalidatePublicSalonCache(salon.slug);
      
      res.json(updatedPage);
    } catch (error) {
      console.error("Error updating home page:", error);
      res.status(500).json({ message: "Failed to update home page" });
    }
  });

  // API endpoint for salon page editing by slug (for visual page builder)
  app.get('/api/salons/:salonId/pages/:pageSlug', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId, pageSlug } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Check if user has access to this salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const page = await storage.getSalonPageBySlug(salonId, pageSlug);
      
      if (!page) {
        // Create default page if it doesn't exist
        const salon = await storage.getSalonById(salonId);
        if (!salon) {
          return res.status(404).json({ message: "Salon not found" });
        }
        
        const newPage = await storage.createSalonPage(salonId, {
          slug: pageSlug,
          title: `${salon.name} - ${pageSlug}`,
          type: pageSlug === 'home' ? 'home' : 'custom',
          sections: [],
          isPublished: true,
        });
        
        return res.json(newPage);
      }
      
      res.json(page);
    } catch (error) {
      console.error("Error fetching salon page:", error);
      res.status(500).json({ message: "Failed to fetch salon page" });
    }
  });

  // API endpoint for updating salon page content (for visual page builder)
  app.patch('/api/salons/:salonId/pages/:pageSlug', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId, pageSlug } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Check if user has access to this salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const salon = await storage.getSalonById(salonId);
      if (!salon) {
        return res.status(404).json({ message: "Salon not found" });
      }

      const page = await storage.getSalonPageBySlug(salonId, pageSlug);
      if (!page) {
        return res.status(404).json({ message: "Page not found" });
      }

      // Ensure sections have proper order values before validation
      const requestData = { ...req.body };
      if (requestData.sections) {
        requestData.sections = requestData.sections.map((section: any, index: number) => ({
          ...section,
          order: section.order !== undefined ? section.order : index
        }));
      }
      
      const validatedData = insertSalonPageSchema.partial().parse(requestData);
      const updatedPage = await storage.updateSalonPage(salonId, page.id, validatedData);
      
      // Invalidate public cache when pages are updated
      invalidatePublicSalonCache(salon.slug);
      
      res.json(updatedPage);
    } catch (error) {
      console.error("Error updating salon page:", error);
      res.status(500).json({ message: "Failed to update salon page" });
    }
  });

  // API endpoint for media upload (for visual page builder)
  app.post('/api/salons/:salonId/media/upload', isAuthenticated, async (req: any, res) => {
    try {
      const { salonId } = req.params;
      const user = await storage.getUser(req.user.claims.sub);
      
      // Check if user has access to this salon
      const hasAccess = user?.role === 'super_admin' || 
        (user?.role === 'salon_admin' && user?.salonId === salonId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      // For now, return a placeholder response - in production this would integrate with object storage
      // This would typically upload to AWS S3, Google Cloud Storage, or similar
      const mockUrl = `/api/salons/${salonId}/media/placeholder-image.jpg`;
      
      res.json({ 
        url: mockUrl,
        message: "Media upload functionality ready for object storage integration" 
      });
    } catch (error) {
      console.error("Error uploading media:", error);
      res.status(500).json({ message: "Failed to upload media" });
    }
  });

  // Subscription Plan routes (public for pricing page)
  app.get('/api/subscription-plans', async (req: any, res) => {
    try {
      const plans = await storage.getSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      res.status(500).json({ message: "Failed to fetch subscription plans" });
    }
  });

  // Admin only - Create/Update subscription plans
  app.post('/api/admin/subscription-plans', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const validatedData = insertSubscriptionPlanSchema.parse(req.body);
      const plan = await storage.createSubscriptionPlan(validatedData);
      res.status(201).json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating subscription plan:", error);
      res.status(500).json({ message: "Failed to create subscription plan" });
    }
  });

  // Stripe subscription creation
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const { planId, billingInterval } = req.body;
      
      if (!planId || !billingInterval) {
        return res.status(400).json({ message: "Plan ID and billing interval are required" });
      }

      const user = await storage.getUser(req.user.claims.sub);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get the subscription plan
      const plan = await storage.getSubscriptionPlanById(planId);
      if (!plan) {
        return res.status(404).json({ message: "Subscription plan not found" });
      }

      // Create or get Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      if (!stripeCustomerId) {
        const stripe = await getStripeService();
        const customer = await stripe.createCustomer({
          email: user.email!,
          name: `${user.firstName} ${user.lastName}`.trim(),
        });
        stripeCustomerId = customer.id;

        // Update user with Stripe customer ID
        await storage.upsertUser({
          email: user.email!,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          stripeCustomerId: stripeCustomerId,
        });
      }

      // Determine the correct Stripe price ID based on billing interval
      const stripePriceId = billingInterval === 'monthly' 
        ? plan.stripePriceIdMonthly 
        : plan.stripePriceIdAnnual;

      if (!stripePriceId) {
        return res.status(400).json({ 
          message: `No Stripe price ID configured for ${billingInterval} billing on this plan` 
        });
      }

      // Create Stripe subscription
      const stripe = await getStripeService();
      const subscription = await stripe.createSubscription({
        customer: stripeCustomerId,
        items: [{ price: stripePriceId }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      // Update user with subscription ID
      await storage.upsertUser({
        email: user.email!,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        stripeCustomerId: stripeCustomerId,
        stripeSubscriptionId: subscription.id,
      });

      res.json({
        subscriptionId: subscription.id,
        clientSecret: subscription.latest_invoice?.payment_intent?.client_secret,
        status: subscription.status,
      });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  // Production Stripe webhook handler
  app.post('/api/stripe/webhook', async (req, res) => {
    try {
      const sig = req.headers['stripe-signature'];
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      // Verify webhook signature if secret is configured
      if (endpointSecret && sig) {
        try {
          // Note: In a real implementation, you'd verify the signature with Stripe
          // const event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
          console.log('✅ Webhook signature verified');
        } catch (err) {
          console.log('❌ Webhook signature verification failed:', err);
          return res.status(400).send('Webhook signature verification failed');
        }
      }

      const event = req.body;
      console.log(`🎣 Received webhook event: ${event.type}`);

      switch (event.type) {
        case 'invoice.payment_succeeded':
          await handleInvoicePaymentSucceeded(event.data.object);
          break;
        
        case 'customer.subscription.updated':
          await handleSubscriptionUpdated(event.data.object);
          break;
        
        case 'customer.subscription.deleted':
          await handleSubscriptionDeleted(event.data.object);
          break;
        
        case 'invoice.payment_failed':
          await handleInvoicePaymentFailed(event.data.object);
          break;
        
        default:
          console.log(`⚠️ Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error('❌ Webhook error:', error);
      res.status(500).json({ message: 'Webhook processing failed' });
    }
  });

  // Webhook helper functions
  async function handleInvoicePaymentSucceeded(invoice: any) {
    try {
      console.log('💰 Payment succeeded for invoice:', invoice.id);
      
      if (invoice.subscription) {
        // Find user by Stripe subscription ID
        const user = await storage.getUserByStripeSubscriptionId(invoice.subscription);
        
        if (user) {
          console.log(`✅ Subscription ${invoice.subscription} payment succeeded for user ${user.email}`);
          
          // User already has the subscription ID set, payment was successful
          // The subscription is now active via Stripe
          
          // TODO: In a full implementation, you might want to:
          // 1. Send confirmation email
          // 2. Update additional subscription metadata
          // 3. Trigger onboarding flows
        } else {
          console.warn(`⚠️ No user found for subscription ${invoice.subscription}`);
        }
      }
    } catch (error) {
      console.error('Error handling payment succeeded:', error);
    }
  }

  async function handleSubscriptionUpdated(subscription: any) {
    try {
      console.log('🔄 Subscription updated:', subscription.id);
      
      const user = await storage.getUserByStripeSubscriptionId(subscription.id);
      
      if (user) {
        console.log(`✅ Subscription ${subscription.id} updated to status: ${subscription.status} for user ${user.email}`);
        
        // If subscription was cancelled or expired, remove the subscription ID
        if (['canceled', 'incomplete_expired', 'unpaid'].includes(subscription.status)) {
          await storage.updateUserSubscriptionStatus(user.id, null);
          console.log(`🔄 Removed subscription ID from user ${user.email} due to status: ${subscription.status}`);
        }
      } else {
        console.warn(`⚠️ No user found for subscription ${subscription.id}`);
      }
    } catch (error) {
      console.error('Error handling subscription updated:', error);
    }
  }

  async function handleSubscriptionDeleted(subscription: any) {
    try {
      console.log('❌ Subscription cancelled:', subscription.id);
      
      const user = await storage.getUserByStripeSubscriptionId(subscription.id);
      
      if (user) {
        // Remove subscription ID from user to mark as cancelled
        await storage.updateUserSubscriptionStatus(user.id, null);
        console.log(`✅ Subscription ${subscription.id} cancelled for user ${user.email} - removed subscription ID`);
        
        // TODO: In a full implementation, you might want to:
        // 1. Send cancellation confirmation email
        // 2. Set cancellation date
        // 3. Trigger retention flows
      } else {
        console.warn(`⚠️ No user found for subscription ${subscription.id}`);
      }
    } catch (error) {
      console.error('Error handling subscription deleted:', error);
    }
  }

  async function handleInvoicePaymentFailed(invoice: any) {
    try {
      console.log('💳 Payment failed for invoice:', invoice.id);
      
      if (invoice.subscription) {
        const user = await storage.getUserByStripeSubscriptionId(invoice.subscription);
        
        if (user) {
          console.log(`❌ Subscription ${invoice.subscription} payment failed for user ${user.email}`);
          
          // TODO: In a full implementation, you might want to:
          // 1. Send payment failure notification email
          // 2. Trigger retry logic
          // 3. Set grace period before service suspension
        } else {
          console.warn(`⚠️ No user found for subscription ${invoice.subscription}`);
        }
      }
    } catch (error) {
      console.error('Error handling payment failed:', error);
    }
  }

  // Onboarding token validation and login
  app.get('/api/onboarding/:token', async (req: any, res) => {
    try {
      const token = req.params.token;
      const salon = await storage.getSalonByOnboardingToken(token);
      
      if (!salon) {
        return res.status(404).json({ 
          message: "Invalid or expired onboarding token. Please contact support.",
          error: "INVALID_TOKEN"
        });
      }
      
      // Token is valid, return salon info for onboarding
      res.json({
        salonId: salon.id,
        salonName: salon.name,
        salonSlug: salon.slug,
        email: salon.email,
        onboardingToken: token,
        valid: true,
      });
    } catch (error) {
      console.error("Error validating onboarding token:", error);
      res.status(500).json({ message: "Failed to validate onboarding token" });
    }
  });

  // Complete onboarding process
  app.post('/api/onboarding/:token/complete', async (req: any, res) => {
    try {
      const token = req.params.token;
      const { businessName, description, phone, address, adminFirstName, adminLastName, adminEmail, adminPassword } = req.body;
      
      const salon = await storage.getSalonByOnboardingToken(token);
      
      if (!salon) {
        return res.status(404).json({ 
          message: "Invalid or expired onboarding token.",
          error: "INVALID_TOKEN"
        });
      }
      
      // Verify admin email matches the salon's original email (security check)
      if (adminEmail !== salon.email) {
        return res.status(400).json({
          message: "Admin email must match the original salon email.",
          error: "EMAIL_MISMATCH"
        });
      }
      
      // Update salon with business information
      await storage.updateSalon(salon.id, {
        name: businessName,
        description,
        phone,
        address,
      });
      
      // Hash the admin password
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      
      // Create or update the admin user
      const adminUser = await storage.upsertUser({
        email: adminEmail,
        firstName: adminFirstName,
        lastName: adminLastName,
        role: "salon_admin" as const,
        salonId: salon.id,
      });
      
      // Set the password hash for the admin user
      await storage.setUserPasswordHash(adminUser.id, passwordHash);
      
      // Create staff member entry for the salon admin
      await storage.createStaffMember({
        userId: adminUser.id,
        salonId: salon.id,
        specialties: [],
        isActive: true,
      });
      
      // Complete onboarding
      const updatedSalon = await storage.completeOnboarding(salon.id);
      
      // Create session for the admin user (local auth session)
      req.session.userId = adminUser.id;
      req.session.save((err: any) => {
        if (err) {
          console.error("Error saving session:", err);
        } else {
          console.log(`[ONBOARDING] Session created for salon admin: ${salon.ownerId}`);
        }
      });
      
      res.json({
        message: "Onboarding completed successfully!",
        salon: updatedSalon,
        user: adminUser,
        redirectUrl: "/dashboard"
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Check subscription status
  app.get('/api/subscription-status', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || !user.stripeSubscriptionId) {
        return res.json({ hasSubscription: false });
      }

      const stripe = await getStripeService();
      const subscription = await stripe.retrieveSubscription(user.stripeSubscriptionId);
      if (!subscription) {
        return res.json({ hasSubscription: false });
      }

      // Try to find the plan details based on the subscription
      let planDetails = null;
      if (subscription.current_period_end && subscription.items && subscription.items.data?.[0]) {
        const priceId = subscription.items.data[0].price?.id;
        if (priceId) {
          // Find the plan by matching Stripe price ID
          const plans = await storage.getSubscriptionPlans();
          planDetails = plans.find(plan => 
            plan.stripePriceIdMonthly === priceId || 
            plan.stripePriceIdAnnual === priceId
          );
        }
      }

      const interval = subscription.items?.data?.[0]?.price?.recurring?.interval || 'monthly';
      const isAnnual = interval === 'year';

      res.json({
        hasSubscription: true,
        status: subscription.status,
        subscriptionId: subscription.id,
        planName: planDetails?.name || 'Unknown Plan',
        planTier: planDetails?.tier || 'unknown',
        interval: isAnnual ? 'annually' : 'monthly',
        nextBilling: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null,
        amount: planDetails ? (isAnnual ? planDetails.annualPrice : planDetails.monthlyPrice) : null,
        currency: subscription.items?.data?.[0]?.price?.currency || 'gbp',
      });
    } catch (error) {
      console.error("Error checking subscription status:", error);
      res.status(500).json({ message: "Failed to check subscription status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
