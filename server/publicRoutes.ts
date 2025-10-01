import express from "express";
import { z } from "zod";
import { storage } from "./storage";
import { siteResolver, type SiteRequest, invalidateSalonCache } from "./middleware/siteResolver";
import { seoInjection } from "./middleware/seoInjection";
import { insertBookingSchema, insertCustomerSchema, publicBookingSchema, multiTreatmentBookingSchema } from "@shared/schema";
import { URL } from "url";
import { salonCache, generateCacheKey } from "./services/cache";
import { 
  etagMiddleware, 
  performanceMiddleware, 
  trackDbQuery,
  trackCacheHit,
  trackCacheMiss,
  publicSalonCacheHeaders,
  securityHeaders
} from "./middleware/performance";

const router = express.Router();

// Enhanced rate limiting middleware with proper proxy support
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const bookingRateLimitStore = new Map<string, { count: number; resetTime: number }>(); // Per-salon+email rate limiting

// SECURITY FIX: Use Express's built-in req.ip which respects trust proxy setting
// This is secure against header spoofing when trust proxy is properly configured

// Validate URLs to prevent SSRF attacks
function isValidURL(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    // Only allow HTTP/HTTPS protocols
    if (!['http:', 'https:'].includes(url.protocol)) {
      return false;
    }
    // Block localhost and private networks
    const hostname = url.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname.startsWith('127.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.16.') ||
      hostname.startsWith('172.17.') ||
      hostname.startsWith('172.18.') ||
      hostname.startsWith('172.19.') ||
      hostname.startsWith('172.20.') ||
      hostname.startsWith('172.21.') ||
      hostname.startsWith('172.22.') ||
      hostname.startsWith('172.23.') ||
      hostname.startsWith('172.24.') ||
      hostname.startsWith('172.25.') ||
      hostname.startsWith('172.26.') ||
      hostname.startsWith('172.27.') ||
      hostname.startsWith('172.28.') ||
      hostname.startsWith('172.29.') ||
      hostname.startsWith('172.30.') ||
      hostname.startsWith('172.31.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const createRateLimit = (windowMs: number, max: number, customStore?: Map<string, { count: number; resetTime: number }>) => {
  const store = customStore || rateLimitStore;
  
  return (req: any, res: any, next: any) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    
    // Clean up expired entries periodically
    if (Math.random() < 0.1) { // 10% chance to clean up on each request
      for (const [k, v] of Array.from(store.entries())) {
        if (now > v.resetTime) {
          store.delete(k);
        }
      }
    }
    
    const current = store.get(key) || { count: 0, resetTime: now + windowMs };
    
    if (now > current.resetTime) {
      current.count = 1;
      current.resetTime = now + windowMs;
    } else {
      current.count++;
    }
    
    store.set(key, current);
    
    if (current.count > max) {
      return res.status(429).json({
        message: "Too many requests from this IP, please try again later.",
        retryAfter: Math.ceil((current.resetTime - now) / 1000)
      });
    }
    
    // Add rate limit headers
    res.set({
      'X-RateLimit-Limit': max.toString(),
      'X-RateLimit-Remaining': Math.max(0, max - current.count).toString(),
      'X-RateLimit-Reset': Math.ceil(current.resetTime / 1000).toString()
    });
    
    next();
  };
};

// Per-salon+email rate limiting for bookings
const createBookingRateLimit = (windowMs: number, max: number) => {
  return (req: any, res: any, next: any) => {
    const salonId = req.salonId;
    // Support both single booking (customerInfo.email) and multi-booking (customerData.customerEmail) schemas
    const email = req.body?.customerInfo?.email || req.body?.customerData?.customerEmail;
    
    if (!salonId || !email) {
      return next(); // Skip if no salon or email
    }
    
    const key = `${salonId}:${email.toLowerCase()}`;
    const now = Date.now();
    
    const current = bookingRateLimitStore.get(key) || { count: 0, resetTime: now + windowMs };
    
    if (now > current.resetTime) {
      current.count = 1;
      current.resetTime = now + windowMs;
    } else {
      current.count++;
    }
    
    bookingRateLimitStore.set(key, current);
    
    if (current.count > max) {
      return res.status(429).json({
        message: "Too many booking requests for this email address, please try again later.",
        code: "BOOKING_RATE_LIMIT_EXCEEDED",
        retryAfter: Math.ceil((current.resetTime - now) / 1000)
      });
    }
    
    next();
  };
};

// Rate limiting for public endpoints
const publicRateLimit = createRateLimit(15 * 60 * 1000, 100); // 100 requests per 15 minutes

// Rate limiting for booking creation - allows reasonable booking attempts
const bookingRateLimit = createRateLimit(5 * 60 * 1000, 20); // 20 requests per 5 minutes
const perSalonBookingRateLimit = createBookingRateLimit(60 * 60 * 1000, 10); // 10 bookings per hour per salon+email

// Apply comprehensive middleware to all public site routes
// SECURITY NOTE: securityHeaders is applied globally in server/index.ts - removed from here to avoid duplication
router.use('/api/public/site/:slug*', 
  etagMiddleware,
  performanceMiddleware,
  publicRateLimit, 
  siteResolver, 
  publicSalonCacheHeaders,
  seoInjection
);

// HTML template function for server-side rendering
function generateHTMLPage(seoData: any, salon: any, pageData: any = {}): string {
  // Validate URLs in SEO data for security
  const safeSeoData = { ...seoData };
  if (safeSeoData.ogImage && !isValidURL(safeSeoData.ogImage)) {
    delete safeSeoData.ogImage;
  }
  if (safeSeoData.ogUrl && !isValidURL(safeSeoData.ogUrl)) {
    delete safeSeoData.ogUrl;
  }
  if (safeSeoData.canonical && !isValidURL(safeSeoData.canonical)) {
    delete safeSeoData.canonical;
  }
  if (safeSeoData.twitterImage && !isValidURL(safeSeoData.twitterImage)) {
    delete safeSeoData.twitterImage;
  }

  const escapeHtml = (unsafe: string) => unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  // generateMetaTags function removed - SEO handled by seoInjection middleware

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
    <!-- SEO meta tags handled by seoInjection middleware to avoid duplication -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Architects+Daughter&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Fira+Code:wght@300..700&family=Geist+Mono:wght@100..900&family=Geist:wght@100..900&family=IBM+Plex+Mono:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;1,100;1,200;1,300;1,400;1,500;1,600;1,700&family=IBM+Plex+Sans:ital,wght@0,100..700;1,100..700&family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Lora:ital,wght@0,400..700;1,400..700&family=Merriweather:ital,opsz,wght@0,18..144,300..900;1,18..144,300..900&family=Montserrat:ital,wght@0,100..900;1,100..900&family=Open+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&family=Oxanium:wght@200..800&family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&family=Roboto+Mono:ital,wght@0,100..700;1,100..700&family=Roboto:ital,wght@0,100..900;1,100..900&family=Source+Code+Pro:ital,wght@0,200..900;1,200..900&family=Source+Serif+4:ital,opsz,wght@0,8..60,200..900;1,8..60,200..900&family=Space+Grotesk:wght@300..700&family=Space+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet">
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "BeautySalon",
      "name": "${escapeHtml(salon.name || '')}",
      "description": "${escapeHtml(salon.description || '')}",
      "url": "${escapeHtml(safeSeoData.canonical || '')}",
      "telephone": "${escapeHtml(salon.phone || '')}",
      "email": "${escapeHtml(salon.email || '')}",
      "address": "${escapeHtml(salon.address || '')}"
    }
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script>
      // Pre-load salon data for SPA
      window.__SALON_DATA__ = ${JSON.stringify(pageData)};
    </script>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;
}

/**
 * GET /api/public/site/:slug.html - HTML version for SEO crawlers
 * Returns HTML with injected meta tags for search engine optimization
 */
router.get('/api/public/site/:slug.html', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Get salon site configuration
    const salonSite = await storage.getSalonSiteBySalonId(salonId);
    
    // Get published pages for navigation
    const pages = await storage.getSalonPagesBySalonId(salonId);
    const publishedPages = pages.filter(page => page.isPublished);

    // Get featured services (first 6 active services)
    const allServices = await storage.getServicesBySalon(salonId);
    const featuredServices = allServices.filter(service => service.isActive).slice(0, 6);

    const pageData = {
      salon: {
        id: salon.id,
        name: salon.name,
        slug: salon.slug,
        description: salon.description,
        email: salon.email,
        phone: salon.phone,
        address: salon.address,
        logoUrl: salon.logoUrl,
        bannerUrl: salon.bannerUrl,
        primaryColor: salon.primaryColor,
        secondaryColor: salon.secondaryColor,
      },
      site: salonSite ? {
        templateKey: salonSite.templateKey,
        theme: salonSite.theme,
        navigation: salonSite.navigation,
        footer: salonSite.footer,
      } : null,
      pages: publishedPages.map(page => ({
        id: page.id,
        slug: page.slug,
        title: page.title,
        type: page.type,
      })),
      featuredServices: featuredServices.map(service => ({
        id: service.id,
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        category: service.category,
      })),
      seo: req.seoData,
    };

    const html = generateHTMLPage(req.seoData, salon, pageData);
    res.set('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    console.error('Error loading salon HTML homepage:', error);
    res.status(500).send('<html><head><title>Error</title></head><body><h1>Page not available</h1></body></html>');
  }
});

// Helper function to build complete salon data structure with caching
async function buildBasePageData(salonId: string, salon: any, seoData: any, req?: any) {
  // Try to get cached data first
  const cacheKey = `basePageData-${salonId}`;
  let cachedData = salonCache.getPublicData(cacheKey);
  
  if (cachedData) {
    // Track cache hit
    if (req) trackCacheHit(req);
    return { ...cachedData, seo: seoData };
  }
  
  // Track cache miss and database queries
  if (req) {
    trackCacheMiss(req);
    trackDbQuery(req); // Will track 4 DB queries
  }
  
  const [salonSite, pages, allServices, staff] = await Promise.all([
    storage.getSalonSiteBySalonId(salonId),
    storage.getSalonPagesBySalonId(salonId),
    storage.getServicesBySalon(salonId),
    storage.getStaffBySalon(salonId)
  ]);

  const publishedPages = pages.filter(page => page.isPublished);
  const featuredServices = allServices.filter(service => service.isActive).slice(0, 6);
  const activeStaff = staff.filter(member => member.isActive);

  const baseData = {
    salon: {
      id: salon.id,
      name: salon.name,
      slug: salon.slug,
      description: salon.description,
      email: salon.email,
      phone: salon.phone,
      address: salon.address,
      logoUrl: salon.logoUrl,
      bannerUrl: salon.bannerUrl,
      primaryColor: salon.primaryColor,
      secondaryColor: salon.secondaryColor,
    },
    site: salonSite ? {
      templateKey: salonSite.templateKey,
      theme: salonSite.theme,
      navigation: salonSite.navigation,
      footer: salonSite.footer,
    } : null,
    pages: publishedPages.map(page => ({
      id: page.id,
      slug: page.slug,
      title: page.title,
      type: page.type,
    })),
    featuredServices: featuredServices.map(service => ({
      id: service.id,
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: service.price,
      category: service.category,
    })),
    staff: activeStaff.map(member => ({
      id: member.id,
      name: `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || 'Staff Member',
      role: 'Beauty Professional', // Default role - could be enhanced with role field in future
      avatarUrl: member.user.profileImageUrl || null,
      shortBio: null, // Not available in current schema
      specialties: member.specialties || [],
      workingHours: member.workingHours || {},
      isActive: member.isActive,
    })),
    testimonials: [], // No testimonials table yet, provide empty array for future use
    seo: seoData,
  };
  
  // Cache the base data (without seo since it varies by page)
  const cacheData = { ...baseData };
  delete cacheData.seo;
  salonCache.setPublicData(cacheKey, cacheData);
  
  return baseData;
}

/**
 * GET /api/public/site/:slug - Main salon website
 * Returns salon information and site configuration for the homepage
 */
router.get('/api/public/site/:slug', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Check if this is a crawler requesting HTML
    const userAgent = req.headers['user-agent'] || '';
    const isCrawler = /bot|crawl|slurp|spider|facebookexternalhit|twitterbot|linkedinbot/i.test(userAgent);
    
    if (isCrawler) {
      // Redirect crawlers to HTML version
      return res.redirect(301, `/api/public/site/${salon.slug}.html`);
    }

    // Get base page data
    const baseData = await buildBasePageData(salonId, salon, req.seoData);

    // Get home page sections from salon_pages table
    const homePage = await storage.getPublishedSalonPageBySlug(salonId, 'home');
    const sections = homePage?.sections || [];

    const response = {
      ...baseData,
      sections,
    };

    // Add caching headers for performance
    res.set({
      'Cache-Control': 'public, max-age=300, s-maxage=600', // 5 min browser, 10 min CDN
      'ETag': `"home-${salon.slug}-${salon.updatedAt?.getTime() || Date.now()}"`,
      'Last-Modified': salon.updatedAt?.toUTCString() || new Date().toUTCString(),
    });

    res.json(response);
  } catch (error) {
    console.error('Error loading salon homepage:', error);
    res.status(500).json({ 
      message: "Failed to load salon homepage" 
    });
  }
});

/**
 * GET /api/public/site/:slug/services - Services page
 * Returns all active services offered by the salon
 */
router.get('/api/public/site/:slug/services', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Get base page data for consistent structure
    const baseData = await buildBasePageData(salonId, salon, req.seoData);

    // Get all active services grouped by category
    const allServices = await storage.getServicesBySalon(salonId);
    const activeServices = allServices.filter(service => service.isActive);

    // Group services by category
    const servicesByCategory: Record<string, typeof activeServices> = {};
    activeServices.forEach(service => {
      const category = service.category || 'General';
      if (!servicesByCategory[category]) {
        servicesByCategory[category] = [];
      }
      servicesByCategory[category].push(service);
    });

    // Get services page sections if it exists
    const servicesPage = await storage.getPublishedSalonPageBySlug(salonId, 'services');
    const sections = servicesPage?.sections || [];

    const response = {
      ...baseData,
      featuredServices: activeServices.map(service => ({
        id: service.id,
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        category: service.category,
      })),
      services: activeServices.map(service => ({
        id: service.id,
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        category: service.category,
      })),
      servicesByCategory,
      sections,
    };

    // Add caching headers for performance
    res.set({
      'Cache-Control': 'public, max-age=300, s-maxage=600',
      'ETag': `"services-${salon.slug}-${salon.updatedAt?.getTime() || Date.now()}"`,
      'Last-Modified': salon.updatedAt?.toUTCString() || new Date().toUTCString(),
    });

    res.json(response);
  } catch (error) {
    console.error('Error loading salon services:', error);
    res.status(500).json({ 
      message: "Failed to load salon services" 
    });
  }
});

/**
 * GET /api/public/site/:slug/availability - Get available time slots
 * Query params:
 * - date: YYYY-MM-DD (required)
 * - serviceId: service UUID (optional, for single service)
 * - staffMemberId: staff UUID (optional, filter by specific staff)
 * - serviceIds: comma-separated service UUIDs (optional, for multi-treatment)
 * Returns available time slots considering staff schedules and existing bookings
 */
router.get('/api/public/site/:slug/availability', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;
    const { date, serviceId, staffMemberId, serviceIds } = req.query;

    // Validate date parameter
    if (!date || typeof date !== 'string') {
      return res.status(400).json({ 
        message: "Date parameter is required (format: YYYY-MM-DD)" 
      });
    }

    // Import utilities
    const {
      parseTimeOnDate,
      generateTimeSlots,
      getStaffWorkingPeriods,
      getBusinessHoursPeriods,
      intersectPeriods,
      subtractBookedPeriods,
      filterSlotsByTimeConstraints,
    } = await import('./utils/availability');
    const { parseISO, format, startOfDay, endOfDay } = await import('date-fns');
    const { defaultSalonSchedulingSettings } = await import('@shared/schema');

    // Parse and validate the requested date
    let requestedDate: Date;
    try {
      requestedDate = parseISO(date);
      if (isNaN(requestedDate.getTime())) {
        throw new Error('Invalid date');
      }
    } catch (error) {
      return res.status(400).json({ 
        message: "Invalid date format. Use YYYY-MM-DD" 
      });
    }

    // Get salon scheduling settings
    const salonSettings = salon.settings as any || {};
    const schedulingSettings = {
      ...defaultSalonSchedulingSettings,
      ...(salonSettings.scheduling || {}),
    };

    // Determine which services we're checking availability for
    let targetServiceIds: string[] = [];
    if (serviceIds && typeof serviceIds === 'string') {
      targetServiceIds = serviceIds.split(',').map(id => id.trim());
    } else if (serviceId && typeof serviceId === 'string') {
      targetServiceIds = [serviceId];
    }

    // If no services specified, return error
    if (targetServiceIds.length === 0) {
      return res.status(400).json({
        message: "At least one service must be specified (serviceId or serviceIds)"
      });
    }

    // Get service details
    const services = await Promise.all(
      targetServiceIds.map(id => storage.getServiceById(id))
    );

    // Validate all services exist and belong to this salon
    for (let i = 0; i < services.length; i++) {
      const service = services[i];
      if (!service) {
        return res.status(404).json({
          message: `Service not found: ${targetServiceIds[i]}`
        });
      }
      if (service.salonId !== salonId) {
        return res.status(403).json({
          message: `Service ${service.id} does not belong to this salon`
        });
      }
    }

    // Calculate total duration needed for all services
    const totalDuration = services.reduce((sum: number, service: any) => sum + service.duration, 0);

    // Get day name for schedule lookup
    const dayName = format(requestedDate, 'EEEE').toLowerCase();

    // Get business hours for this day
    const businessHours = schedulingSettings.businessHours[dayName];
    if (!businessHours || !businessHours.isOpen) {
      return res.json({
        date,
        dayName,
        available: false,
        reason: `Salon is closed on ${format(requestedDate, 'EEEE')}s`,
        slots: [],
      });
    }

    const businessPeriods = getBusinessHoursPeriods(
      requestedDate,
      schedulingSettings.businessHours,
      dayName
    );

    // Get staff members (either specific staff or all active staff)
    let staffMembers;
    if (staffMemberId && typeof staffMemberId === 'string') {
      const staff = await storage.getStaffMemberById(staffMemberId);
      if (!staff || staff.salonId !== salonId) {
        return res.status(404).json({
          message: "Staff member not found or doesn't belong to this salon"
        });
      }
      staffMembers = [staff];
    } else {
      const allStaff = await storage.getStaffBySalon(salonId);
      staffMembers = allStaff.filter(s => s.isActive);
    }

    if (staffMembers.length === 0) {
      return res.json({
        date,
        dayName,
        available: false,
        reason: "No staff members available",
        slots: [],
      });
    }

    // Get existing bookings for this day
    const dayStart = startOfDay(requestedDate);
    const dayEnd = endOfDay(requestedDate);
    const existingBookings = await storage.getBookingsByDateRange(
      salonId,
      dayStart,
      dayEnd
    );

    // Process each staff member's availability
    const staffAvailabilityMap = new Map<string, any[]>();

    for (const staff of staffMembers) {
      // Extract working hours from staff object (handle nested workingHours property)
      let workingHoursData = staff.workingHours as any;
      if (workingHoursData && workingHoursData.workingHours) {
        // Nested format: { workingHours: {...}, breaks: {}, timeOff: [] }
        workingHoursData = workingHoursData.workingHours;
      }
      
      // Get staff working periods
      const staffPeriods = getStaffWorkingPeriods(
        requestedDate,
        workingHoursData,
        dayName
      );

      // If staff has no working hours, skip
      if (staffPeriods.length === 0) {
        continue;
      }

      // Intersect staff hours with business hours
      const availablePeriods = intersectPeriods(staffPeriods, businessPeriods);

      // Get booked periods for this staff member
      const staffBookedPeriods = [];
      
      for (const booking of existingBookings) {
        if (booking.status === 'cancelled') continue;

        // For multi-treatment bookings, check booking items
        if (booking.isMultiTreatment) {
          const items = await storage.getBookingItems(booking.id);
          for (const item of items) {
            if (item.staffMemberId === staff.id) {
              const itemEnd = new Date(item.startTime);
              itemEnd.setMinutes(itemEnd.getMinutes() + item.duration);
              staffBookedPeriods.push({
                startTime: new Date(item.startTime),
                endTime: itemEnd,
                staffMemberId: staff.id,
              });
            }
          }
        } else {
          // Single treatment booking
          if (booking.staffMemberId === staff.id) {
            const bookingEnd = new Date(booking.appointmentDate);
            bookingEnd.setMinutes(bookingEnd.getMinutes() + (booking.duration || booking.totalDuration));
            staffBookedPeriods.push({
              startTime: new Date(booking.appointmentDate),
              endTime: bookingEnd,
              staffMemberId: staff.id,
            });
          }
        }
      }

      // Remove booked periods from available periods
      const freePeriodsWithBuffer = subtractBookedPeriods(
        availablePeriods,
        staffBookedPeriods,
        {
          before: schedulingSettings.bufferBeforeMinutes || 0,
          after: schedulingSettings.bufferAfterMinutes || 0,
        }
      );

      // Generate time slots for free periods
      const slots = [];
      for (const period of freePeriodsWithBuffer) {
        const periodSlots = generateTimeSlots(
          period.start,
          period.end,
          totalDuration,
          15 // 15-minute intervals
        );
        slots.push(...periodSlots);
      }

      // Filter by lead time and booking window
      const filteredSlots = filterSlotsByTimeConstraints(
        slots,
        schedulingSettings.leadTime || 120,
        schedulingSettings.bookingWindow || 30,
        schedulingSettings.timezone
      );

      staffAvailabilityMap.set(staff.id, filteredSlots.map(slot => ({
        startTime: slot.startTime.toISOString(),
        endTime: slot.endTime.toISOString(),
        staffMemberId: staff.id,
        staffName: `${staff.userId}`, // Will need to join with user for actual name
      })));
    }

    // Combine slots from all staff
    const allSlots = Array.from(staffAvailabilityMap.values()).flat();

    // Sort slots by start time
    allSlots.sort((a, b) => 
      new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

    res.json({
      date,
      dayName,
      available: allSlots.length > 0,
      totalDuration,
      services: services.map((s: any) => ({
        id: s.id,
        name: s.name,
        duration: s.duration,
      })),
      slots: allSlots,
      businessHours: {
        open: businessHours.openTime,
        close: businessHours.closeTime,
      },
    });

  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({ 
      message: "Failed to fetch availability",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/public/site/:slug/about - About page
 * Returns salon information and about page content
 */
router.get('/api/public/site/:slug/about', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Get base page data for consistent structure
    const baseData = await buildBasePageData(salonId, salon, req.seoData);

    // Get about page content if it exists
    const aboutPage = await storage.getPublishedSalonPageBySlug(salonId, 'about');
    const sections = aboutPage?.sections || [];

    const response = {
      ...baseData,
      sections,
      aboutPage: aboutPage ? {
        title: aboutPage.title,
        sections: aboutPage.sections,
      } : null,
    };

    // Add caching headers for performance
    res.set({
      'Cache-Control': 'public, max-age=300, s-maxage=600',
      'ETag': `"about-${salon.slug}-${salon.updatedAt?.getTime() || Date.now()}"`,
      'Last-Modified': salon.updatedAt?.toUTCString() || new Date().toUTCString(),
    });

    res.json(response);
  } catch (error) {
    console.error('Error loading salon about page:', error);
    res.status(500).json({ 
      message: "Failed to load salon about page" 
    });
  }
});

/**
 * GET /api/public/site/:slug/booking - Booking page
 * Returns services and available slots for booking
 */
router.get('/api/public/site/:slug/booking', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Get base page data for consistent structure
    const baseData = await buildBasePageData(salonId, salon, req.seoData);

    // Get available services for booking
    const allServices = await storage.getServicesBySalon(salonId);
    const availableServices = allServices.filter(service => service.isActive);

    // Get booking page sections if it exists
    const bookingPage = await storage.getPublishedSalonPageBySlug(salonId, 'booking');
    const sections = bookingPage?.sections || [];

    const response = {
      ...baseData,
      featuredServices: availableServices.map(service => ({
        id: service.id,
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        category: service.category,
      })),
      services: availableServices.map(service => ({
        id: service.id,
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        category: service.category,
      })),
      sections,
      // Ensure staff data is available for booking
      staff: baseData.staff,
    };

    // Add shorter cache time for booking data (more dynamic)
    res.set({
      'Cache-Control': 'public, max-age=120, s-maxage=300', // 2 min browser, 5 min CDN
      'ETag': `"booking-${salon.slug}-${salon.updatedAt?.getTime() || Date.now()}"`,
      'Last-Modified': salon.updatedAt?.toUTCString() || new Date().toUTCString(),
    });

    res.json(response);
  } catch (error) {
    console.error('Error loading booking page:', error);
    res.status(500).json({ 
      message: "Failed to load booking page" 
    });
  }
});

/**
 * POST /api/public/site/:slug/booking - Create secure booking with conflict checking
 * Creates a new booking for the salon with comprehensive security validation
 * and conflict checking to prevent double bookings
 */
router.post('/api/public/site/:slug/booking', bookingRateLimit, perSalonBookingRateLimit, async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    console.log('[BOOKING DEBUG] Request body:', JSON.stringify(req.body, null, 2));

    // Validate request using the new public booking schema
    const validatedData = publicBookingSchema.parse(req.body);
    
    console.log('[BOOKING DEBUG] Validated data:', JSON.stringify(validatedData, null, 2));

    // Salon scoping validation: Ensure service belongs to this salon
    console.log('[BOOKING DEBUG] Checking if service belongs to salon...');
    const serviceExists = await storage.validateServiceBelongsToSalon(validatedData.serviceId, salonId);
    console.log('[BOOKING DEBUG] Service exists for salon:', serviceExists);
    if (!serviceExists) {
      console.log('[BOOKING DEBUG] Service validation failed');
      return res.status(400).json({
        success: false,
        error: "Service not found or not available for this salon",
        details: { code: "INVALID_SERVICE" }
      });
    }

    // SECURITY FIX: Require staff member selection for proper conflict checking
    if (!validatedData.staffMemberId) {
      console.log('[BOOKING DEBUG] No staff member ID provided');
      return res.status(400).json({
        success: false,
        error: "Staff member selection is required for booking",
        details: { code: "STAFF_REQUIRED" }
      });
    }

    // Salon scoping validation: Ensure staff member belongs to this salon
    console.log('[BOOKING DEBUG] Checking if staff belongs to salon...');
    const staffExists = await storage.validateStaffBelongsToSalon(validatedData.staffMemberId, salonId);
    console.log('[BOOKING DEBUG] Staff exists for salon:', staffExists);
    if (!staffExists) {
      console.log('[BOOKING DEBUG] Staff validation failed');
      return res.status(400).json({
        success: false,
        error: "Staff member not found or not available for this salon",
        details: { code: "INVALID_STAFF" }
      });
    }

    // Get service details for duration and pricing
    const requestedService = await storage.getServiceById(validatedData.serviceId);
    if (!requestedService) {
      return res.status(400).json({
        success: false,
        error: "Service details could not be retrieved",
        details: { code: "SERVICE_ERROR" }
      });
    }

    // Combine date and time to create appointment datetime
    const [hours, minutes] = validatedData.appointmentTime.split(":").map(Number);
    const appointmentDateTime = new Date(validatedData.appointmentDate);
    appointmentDateTime.setHours(hours, minutes, 0, 0);

    // SECURITY FIX: Validate combined datetime is not in the past
    const now = new Date();
    if (appointmentDateTime <= now) {
      return res.status(400).json({
        success: false,
        error: "Appointment time cannot be in the past. Please select a future date and time.",
        details: { code: "PAST_APPOINTMENT_TIME" }
      });
    }

    // Get salon scheduling settings for validation
    const salonSettings = (salon.settings as any) || {};
    const schedulingSettings = salonSettings.scheduling || {};
    
    // Import default settings if no custom settings exist
    const { defaultSalonSchedulingSettings } = await import("@shared/schema");
    
    // Deep merge settings to preserve per-day defaults
    const activeSettings = {
      ...defaultSalonSchedulingSettings,
      ...schedulingSettings,
      businessHours: {
        ...defaultSalonSchedulingSettings.businessHours
      }
    };
    
    // Merge business hours per day to avoid overwriting defaults
    if (schedulingSettings.businessHours) {
      Object.keys(schedulingSettings.businessHours).forEach(day => {
        activeSettings.businessHours[day] = {
          ...defaultSalonSchedulingSettings.businessHours[day],
          ...schedulingSettings.businessHours[day]
        };
      });
    }

    // SCHEDULING VALIDATION: Check business hours
    const appointmentDay = appointmentDateTime.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[appointmentDay];
    const dayHours = activeSettings.businessHours[dayName];

    console.log('[BOOKING DEBUG] Day:', dayName, 'Hours:', dayHours);

    if (!dayHours || !dayHours.isOpen) {
      return res.status(400).json({
        success: false,
        error: "This salon is closed on the selected day. Please choose a different date.",
        details: { code: "SALON_CLOSED" }
      });
    }

    // Check if appointment time is within business hours
    const appointmentTime = appointmentDateTime.getHours() * 60 + appointmentDateTime.getMinutes();
    
    // Input validation: Ensure times are properly formatted
    if (!dayHours.openTime || !dayHours.closeTime || 
        !dayHours.openTime.match(/^\d{1,2}:\d{2}$/) || 
        !dayHours.closeTime.match(/^\d{1,2}:\d{2}$/)) {
      return res.status(500).json({
        success: false,
        error: "Salon business hours are not properly configured. Please contact the salon.",
        details: { code: "INVALID_BUSINESS_HOURS_CONFIG" }
      });
    }
    
    const [openHour, openMin] = dayHours.openTime.split(':').map(Number);
    const [closeHour, closeMin] = dayHours.closeTime.split(':').map(Number);
    
    // Validate parsed times
    if (isNaN(openHour) || isNaN(openMin) || isNaN(closeHour) || isNaN(closeMin) ||
        openHour < 0 || openHour > 23 || closeHour < 0 || closeHour > 23 ||
        openMin < 0 || openMin > 59 || closeMin < 0 || closeMin > 59) {
      return res.status(500).json({
        success: false,
        error: "Salon business hours are not properly configured. Please contact the salon.",
        details: { code: "INVALID_BUSINESS_HOURS_CONFIG" }
      });
    }
    
    const openTimeMinutes = openHour * 60 + openMin;
    const closeTimeMinutes = closeHour * 60 + closeMin;

    console.log('[BOOKING DEBUG] Appointment time check:', { appointmentTime, openTimeMinutes, closeTimeMinutes });
    
    if (appointmentTime < openTimeMinutes || appointmentTime >= closeTimeMinutes) {
      return res.status(400).json({
        success: false,
        error: `This salon is only open from ${dayHours.openTime} to ${dayHours.closeTime} on ${dayName}s. Please select a time within business hours.`,
        details: { code: "OUTSIDE_BUSINESS_HOURS" }
      });
    }

    // SCHEDULING VALIDATION: Check if appointment end time is within business hours
    const appointmentEndTime = appointmentTime + requestedService.duration;
    console.log('[BOOKING DEBUG] End time check:', { 
      serviceName: requestedService.name,
      serviceDuration: requestedService.duration, 
      appointmentEndTime, 
      closeTimeMinutes,
      wouldEndAfter: appointmentEndTime > closeTimeMinutes 
    });
    
    if (appointmentEndTime > closeTimeMinutes) {
      return res.status(400).json({
        success: false,
        error: `This appointment would end after closing time. The ${requestedService.name} service takes ${requestedService.duration} minutes and would end at ${Math.floor(appointmentEndTime/60)}:${String(appointmentEndTime%60).padStart(2,'0')}, but we close at ${dayHours.closeTime}. Please select an earlier time.`,
        details: { code: "APPOINTMENT_ENDS_AFTER_CLOSE" }
      });
    }

    // SCHEDULING VALIDATION: Buffer time validation
    const bufferBefore = activeSettings.bufferBeforeMinutes || 0;
    const bufferAfter = activeSettings.bufferAfterMinutes || 0;
    
    // Validate buffer values are non-negative and reasonable
    if (bufferBefore < 0 || bufferAfter < 0 || bufferBefore > 240 || bufferAfter > 240) {
      return res.status(500).json({
        success: false,
        error: "Salon buffer time settings are invalid. Please contact the salon.",
        details: { code: "INVALID_BUFFER_CONFIG" }
      });
    }
    
    // Check if appointment with buffer fits within business hours
    const appointmentStartWithBuffer = appointmentTime - bufferBefore;
    const appointmentEndWithBuffer = appointmentEndTime + bufferAfter;
    
    if (appointmentStartWithBuffer < openTimeMinutes) {
      return res.status(400).json({
        success: false,
        error: `This appointment time requires a ${bufferBefore}-minute buffer before the service, which would start before opening time. Please select a later time.`,
        details: { code: "BUFFER_BEFORE_VIOLATION" }
      });
    }
    
    if (appointmentEndWithBuffer > closeTimeMinutes) {
      return res.status(400).json({
        success: false,
        error: `This appointment requires a ${bufferAfter}-minute buffer after the service, which would extend past closing time. Please select an earlier time.`,
        details: { code: "BUFFER_AFTER_VIOLATION" }
      });
    }

    // SCHEDULING VALIDATION: Lead time validation
    const leadTimeMinutes = activeSettings.leadTime;
    const leadTimeBuffer = new Date(now.getTime() + leadTimeMinutes * 60 * 1000);
    console.log('[BOOKING DEBUG] Lead time check:', { leadTimeMinutes, now, appointmentDateTime, leadTimeBuffer });
    if (appointmentDateTime < leadTimeBuffer) {
      const leadTimeHours = Math.floor(leadTimeMinutes / 60);
      const leadTimeMins = leadTimeMinutes % 60;
      const leadTimeDisplay = leadTimeHours > 0 
        ? `${leadTimeHours} hour${leadTimeHours > 1 ? 's' : ''}${leadTimeMins > 0 ? ` and ${leadTimeMins} minutes` : ''}`
        : `${leadTimeMins} minutes`;
      
      return res.status(400).json({
        success: false,
        error: `Appointments must be booked at least ${leadTimeDisplay} in advance. Please select a later time.`,
        details: { code: "LEAD_TIME_NOT_MET" }
      });
    }

    // SCHEDULING VALIDATION: Booking window validation
    console.log('[BOOKING DEBUG] Booking window:', activeSettings.bookingWindow);
    if (activeSettings.bookingWindow > 0) {
      const maxBookingDate = new Date(now.getTime() + activeSettings.bookingWindow * 24 * 60 * 60 * 1000);
      if (appointmentDateTime > maxBookingDate) {
        return res.status(400).json({
          success: false,
          error: `Appointments can only be booked up to ${activeSettings.bookingWindow} days in advance. Please select an earlier date.`,
          details: { code: "BOOKING_WINDOW_EXCEEDED" }
        });
      }
    }

    // Check for existing customer or create new one
    const customerEmail = validatedData.customerInfo.email.toLowerCase();
    
    let customer = await storage.getCustomerByEmail(customerEmail, salonId);
    
    if (!customer) {
      customer = await storage.createCustomer({
        firstName: validatedData.customerInfo.firstName,
        lastName: validatedData.customerInfo.lastName,
        email: customerEmail,
        phone: validatedData.customerInfo.phone,
        salonId: salonId,
      });
    }

    // Get staff member details
    const staffMember = await storage.getStaffMemberById(validatedData.staffMemberId!);

    // CONCURRENCY FIX: Create booking with atomic conflict checking
    let booking;
    try {
      booking = await storage.createBookingWithConflictCheck(
        salonId,
        appointmentDateTime,
        requestedService.duration,
        validatedData.staffMemberId!,
        {
          customerId: customer.id,
          serviceId: validatedData.serviceId,
          staffMemberId: validatedData.staffMemberId,
          appointmentDate: appointmentDateTime,
          duration: requestedService.duration,
          totalPrice: requestedService.price,
          commissionAmount: salon.commissionRate ? 
            ((parseFloat(requestedService.price) * parseFloat(salon.commissionRate)) / 100).toString() : "0",
          notes: validatedData.customerInfo.notes,
          status: "confirmed" as any,
          salonId: salonId,
        }
      );
    } catch (error: any) {
      if (error.message === 'BOOKING_CONFLICT') {
        return res.status(409).json({
          success: false,
          error: "This time slot is already booked. Please select a different time.",
          details: { code: "BOOKING_CONFLICT" }
        });
      }
      throw error; // Re-throw other errors
    }

    // Return booking confirmation in the required format
    const response = {
      success: true,
      bookingId: booking.id,
      appointmentDate: validatedData.appointmentDate,
      appointmentTime: validatedData.appointmentTime,
      service: {
        name: requestedService.name,
        duration: requestedService.duration,
        price: requestedService.price,
      },
      staffMember: staffMember ? {
        name: `Staff Member ${staffMember.id}`, // You may want to join with user table for actual name
        role: "Staff",
      } : undefined,
      confirmationMessage: `Your appointment for ${requestedService.name} has been confirmed for ${validatedData.appointmentDate} at ${validatedData.appointmentTime}.`,
    };

    res.status(201).json(response);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('[BOOKING ERROR] Validation failed:', JSON.stringify(error.errors, null, 2));
      return res.status(400).json({ 
        success: false,
        error: "Validation error",
        message: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
        details: { 
          code: "VALIDATION_ERROR",
          errors: error.errors 
        }
      });
    }
    
    console.error('[BOOKING ERROR] Error creating booking:', error);
    res.status(500).json({ 
      success: false,
      error: "Failed to create booking",
      details: { code: "BOOKING_ERROR" }
    });
  }
});

/**
 * Multi-Treatment Booking Endpoint
 * POST /api/public/site/:slug/multi-booking
 * Creates a booking with multiple treatments from cart
 */
router.post('/api/public/site/:slug/multi-booking', bookingRateLimit, perSalonBookingRateLimit, async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;

    // Validate request using the multi-treatment booking schema
    const validatedRequest = multiTreatmentBookingSchema.parse(req.body);
    const { cartData, customerData } = validatedRequest;

    if (!cartData || !Array.isArray(cartData) || cartData.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Cart data is required and must contain at least one treatment",
        details: { code: "EMPTY_CART" }
      });
    }

    if (!customerData || !customerData.customerName || !customerData.customerEmail) {
      return res.status(400).json({
        success: false,
        error: "Customer name and email are required",
        details: { code: "MISSING_CUSTOMER_INFO" }
      });
    }

    // Validate cart items have required fields and verify services exist
    const validatedCartItems = [];
    for (const item of cartData) {
      if (!item.serviceId || !item.startTime) {
        return res.status(400).json({
          success: false,
          error: "All treatments must have a service and scheduled time",
          details: { code: "INCOMPLETE_TREATMENT_DATA" }
        });
      }

      // Validate start time is not in the past
      const startTime = new Date(item.startTime);
      if (startTime <= new Date()) {
        return res.status(400).json({
          success: false,
          error: "Treatment times cannot be in the past",
          details: { code: "PAST_TREATMENT_TIME" }
        });
      }

      // SECURITY: Fetch service data server-side to prevent price/duration tampering
      const service = await storage.getServiceById(item.serviceId);
      if (!service) {
        return res.status(400).json({
          success: false,
          error: `Service with ID ${item.serviceId} not found`,
          details: { code: "INVALID_SERVICE" }
        });
      }

      // Prevent booking of inactive services
      if (service.isActive !== true) {
        return res.status(400).json({
          success: false,
          error: `Service "${service.name}" is currently unavailable`,
          details: { code: "INACTIVE_SERVICE" }
        });
      }

      // Verify service belongs to this salon
      const serviceExists = await storage.validateServiceBelongsToSalon(item.serviceId, salonId);
      if (!serviceExists) {
        return res.status(400).json({
          success: false,
          error: "One or more services are not available for this salon",
          details: { code: "INVALID_SERVICE_FOR_SALON" }
        });
      }

      // Validate staff member if provided
      if (item.staffMemberId) {
        const staffExists = await storage.validateStaffBelongsToSalon(item.staffMemberId, salonId);
        if (!staffExists) {
          return res.status(400).json({
            success: false,
            error: "One or more staff members are not available for this salon",
            details: { code: "INVALID_STAFF_FOR_SALON" }
          });
        }
      }

      // Store server-validated item with canonical price and duration
      validatedCartItems.push({
        serviceId: item.serviceId,
        startTime: startTime,
        staffMemberId: item.staffMemberId || null,
        notes: item.notes || '',
        // Use server-side canonical values to prevent tampering
        duration: service.duration,
        price: parseFloat(service.price),
        serviceName: service.name
      });
    }

    // Get salon scheduling settings for comprehensive validation
    const salonSettings = (salon.settings as any) || {};
    const schedulingSettings = salonSettings.scheduling || {};
    
    // Import default settings if no custom settings exist
    const { defaultSalonSchedulingSettings } = await import("@shared/schema");
    
    // Deep merge settings to preserve per-day defaults
    const activeSettings = {
      ...defaultSalonSchedulingSettings,
      ...schedulingSettings,
      businessHours: {
        ...defaultSalonSchedulingSettings.businessHours
      }
    };
    
    // Merge business hours per day to avoid overwriting defaults
    if (schedulingSettings.businessHours) {
      Object.keys(schedulingSettings.businessHours).forEach(day => {
        activeSettings.businessHours[day] = {
          ...defaultSalonSchedulingSettings.businessHours[day],
          ...schedulingSettings.businessHours[day]
        };
      });
    }

    const now = new Date();

    // Validate each treatment comprehensively
    for (const item of validatedCartItems) {
      const treatmentStart = item.startTime;
      const treatmentEnd = new Date(treatmentStart.getTime() + item.duration * 60 * 1000);
      
      // LEAD TIME VALIDATION
      const leadTimeMinutes = activeSettings.leadTime || 120;
      const leadTimeBuffer = new Date(now.getTime() + leadTimeMinutes * 60 * 1000);
      if (treatmentStart < leadTimeBuffer) {
        const leadTimeHours = Math.floor(leadTimeMinutes / 60);
        const leadTimeMins = leadTimeMinutes % 60;
        const leadTimeDisplay = leadTimeHours > 0 
          ? `${leadTimeHours} hour${leadTimeHours > 1 ? 's' : ''}${leadTimeMins > 0 ? ` and ${leadTimeMins} minutes` : ''}`
          : `${leadTimeMins} minutes`;
        
        return res.status(400).json({
          success: false,
          error: `All treatments must be booked at least ${leadTimeDisplay} in advance. Treatment "${item.serviceName}" violates this requirement.`,
          details: { code: "LEAD_TIME_NOT_MET" }
        });
      }

      // BOOKING WINDOW VALIDATION
      if (activeSettings.bookingWindow > 0) {
        const maxBookingDate = new Date(now.getTime() + activeSettings.bookingWindow * 24 * 60 * 60 * 1000);
        if (treatmentStart > maxBookingDate) {
          return res.status(400).json({
            success: false,
            error: `Treatments can only be booked up to ${activeSettings.bookingWindow} days in advance. Treatment "${item.serviceName}" exceeds this limit.`,
            details: { code: "BOOKING_WINDOW_EXCEEDED" }
          });
        }
      }

      // BUSINESS HOURS VALIDATION
      const treatmentDay = treatmentStart.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayName = dayNames[treatmentDay];
      const dayHours = activeSettings.businessHours[dayName];

      if (!dayHours.isOpen) {
        return res.status(400).json({
          success: false,
          error: `This salon is closed on ${dayName}s. Treatment "${item.serviceName}" is scheduled for a closed day.`,
          details: { code: "SALON_CLOSED" }
        });
      }

      // Validate business hours format
      if (!dayHours.openTime || !dayHours.closeTime || 
          !dayHours.openTime.match(/^\d{1,2}:\d{2}$/) || 
          !dayHours.closeTime.match(/^\d{1,2}:\d{2}$/)) {
        return res.status(500).json({
          success: false,
          error: "Salon business hours are not properly configured. Please contact the salon.",
          details: { code: "INVALID_BUSINESS_HOURS_CONFIG" }
        });
      }
      
      const [openHour, openMin] = dayHours.openTime.split(':').map(Number);
      const [closeHour, closeMin] = dayHours.closeTime.split(':').map(Number);
      
      // Validate parsed times
      if (isNaN(openHour) || isNaN(openMin) || isNaN(closeHour) || isNaN(closeMin) ||
          openHour < 0 || openHour > 23 || closeHour < 0 || closeHour > 23 ||
          openMin < 0 || openMin > 59 || closeMin < 0 || closeMin > 59) {
        return res.status(500).json({
          success: false,
          error: "Salon business hours are not properly configured. Please contact the salon.",
          details: { code: "INVALID_BUSINESS_HOURS_CONFIG" }
        });
      }
      
      const openTimeMinutes = openHour * 60 + openMin;
      const closeTimeMinutes = closeHour * 60 + closeMin;
      const treatmentTimeMinutes = treatmentStart.getHours() * 60 + treatmentStart.getMinutes();
      const treatmentEndMinutes = treatmentEnd.getHours() * 60 + treatmentEnd.getMinutes();

      // Check if treatment start is within business hours
      if (treatmentTimeMinutes < openTimeMinutes || treatmentTimeMinutes >= closeTimeMinutes) {
        return res.status(400).json({
          success: false,
          error: `This salon is only open from ${dayHours.openTime} to ${dayHours.closeTime} on ${dayName}s. Treatment "${item.serviceName}" is scheduled outside business hours.`,
          details: { code: "OUTSIDE_BUSINESS_HOURS" }
        });
      }

      // Check if treatment end is within business hours
      if (treatmentEndMinutes > closeTimeMinutes) {
        return res.status(400).json({
          success: false,
          error: `Treatment "${item.serviceName}" would end after closing time. Please select an earlier time.`,
          details: { code: "APPOINTMENT_ENDS_AFTER_CLOSE" }
        });
      }

      // BUFFER TIME VALIDATION
      const bufferBefore = activeSettings.bufferBeforeMinutes || 0;
      const bufferAfter = activeSettings.bufferAfterMinutes || 0;
      
      // Validate buffer values
      if (bufferBefore < 0 || bufferAfter < 0 || bufferBefore > 240 || bufferAfter > 240) {
        return res.status(500).json({
          success: false,
          error: "Salon buffer time settings are invalid. Please contact the salon.",
          details: { code: "INVALID_BUFFER_CONFIG" }
        });
      }
      
      // Check if treatment with buffer fits within business hours
      const treatmentStartWithBuffer = treatmentTimeMinutes - bufferBefore;
      const treatmentEndWithBuffer = treatmentEndMinutes + bufferAfter;
      
      if (treatmentStartWithBuffer < openTimeMinutes) {
        return res.status(400).json({
          success: false,
          error: `Treatment "${item.serviceName}" requires a ${bufferBefore}-minute buffer before the service, which would start before opening time. Please select a later time.`,
          details: { code: "BUFFER_BEFORE_VIOLATION" }
        });
      }
      
      if (treatmentEndWithBuffer > closeTimeMinutes) {
        return res.status(400).json({
          success: false,
          error: `Treatment "${item.serviceName}" requires a ${bufferAfter}-minute buffer after the service, which would extend past closing time. Please select an earlier time.`,
          details: { code: "BUFFER_AFTER_VIOLATION" }
        });
      }
    }

    // Prepare treatments for conflict checking using server-validated data
    const treatments = validatedCartItems.map((item: any) => ({
      startTime: item.startTime,
      duration: item.duration,
      staffMemberId: item.staffMemberId || undefined,
    }));

    // Check for conflicts with existing bookings
    const hasConflicts = await storage.checkMultiTreatmentConflicts(salonId, treatments);
    if (hasConflicts) {
      return res.status(409).json({
        success: false,
        error: "One or more treatments have scheduling conflicts with existing bookings. Please adjust your times and try again.",
        details: { code: "MULTI_TREATMENT_CONFLICT" }
      });
    }

    // Create customer if they don't exist
    let existingCustomer = await storage.getCustomerByEmail(customerData.customerEmail, salonId);
    
    if (!existingCustomer) {
      existingCustomer = await storage.createCustomer({
        salonId,
        firstName: customerData.customerName.split(' ')[0] || customerData.customerName,
        lastName: customerData.customerName.split(' ').slice(1).join(' ') || '',
        email: customerData.customerEmail,
        phone: customerData.customerPhone || '',
      });
    }

    // Calculate total duration and price using server-validated data
    const totalDuration = validatedCartItems.reduce((sum: number, item: any) => sum + item.duration, 0);
    const totalPrice = validatedCartItems.reduce((sum: number, item: any) => sum + item.price, 0);

    // Create the multi-treatment booking using server-validated data
    const bookingData = {
      salonId,
      customerId: existingCustomer.id,
      appointmentDate: validatedCartItems[0].startTime, // Use earliest treatment time
      status: 'confirmed' as const,
      serviceId: null, // Multi-treatment bookings don't have a single service
      staffMemberId: null, // Multi-treatment bookings don't have a single staff member
      duration: null, // Individual durations are in booking_items
      totalPrice: totalPrice.toString(),
      isMultiTreatment: true,
      totalDuration,
      notes: customerData.notes || '',
    };

    // Prepare booking items using server-validated data
    const bookingItems = validatedCartItems.map((item: any, index: number) => ({
      serviceId: item.serviceId,
      staffMemberId: item.staffMemberId,
      startTime: item.startTime,
      duration: item.duration,
      price: item.price,
      notes: item.notes,
      sortOrder: index,
    }));

    // Create the booking with items
    const newBooking = await storage.createMultiTreatmentBooking(bookingData, bookingItems);

    res.status(201).json({
      success: true,
      booking: {
        id: newBooking.id,
        appointmentDate: newBooking.appointmentDate,
        status: newBooking.status,
        totalTreatments: cartData.length,
        totalDuration,
        totalPrice,
        customer: {
          id: existingCustomer.id,
          name: customerData.customerName,
          email: customerData.customerEmail,
        }
      },
      message: `Multi-treatment booking with ${validatedCartItems.length} treatment${validatedCartItems.length !== 1 ? 's' : ''} submitted successfully. You will receive a confirmation shortly.`
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid booking data",
        details: {
          code: "VALIDATION_ERROR",
          errors: error.errors
        }
      });
    }

    if (error instanceof Error) {
      if (error.message === 'MULTI_TREATMENT_BOOKING_CONFLICT') {
        return res.status(409).json({
          success: false,
          error: "One or more treatments have scheduling conflicts. Please adjust your times and try again.",
          details: { code: "MULTI_TREATMENT_CONFLICT" }
        });
      }
    }

    console.error('Multi-treatment booking error:', error);
    res.status(500).json({
      success: false,
      error: "Failed to create multi-treatment booking. Please try again or contact us directly.",
      details: { code: "INTERNAL_ERROR" }
    });
  }
});

/**
 * GET /api/public/site/:slug/page/:pageSlug - Custom page content
 * Returns content for custom salon pages
 */
router.get('/api/public/site/:slug/page/:pageSlug', async (req: SiteRequest, res) => {
  try {
    const salon = req.salon!;
    const salonId = req.salonId!;
    const pageSlug = req.params.pageSlug;

    if (!pageSlug) {
      return res.status(400).json({ 
        message: "Page slug is required" 
      });
    }

    // Get the requested page
    const page = await storage.getPublishedSalonPageBySlug(salonId, pageSlug);
    
    if (!page) {
      return res.status(404).json({ 
        message: "Page not found",
        slug: pageSlug 
      });
    }

    // Get base page data for consistent structure
    const baseData = await buildBasePageData(salonId, salon, req.seoData);

    const response = {
      ...baseData,
      page: {
        id: page.id,
        slug: page.slug,
        title: page.title,
        type: page.type,
        sections: page.sections,
      },
      sections: page.sections || [],
    };

    // Add caching headers for performance
    res.set({
      'Cache-Control': 'public, max-age=300, s-maxage=600',
      'ETag': `"page-${pageSlug}-${salon.slug}-${page.updatedAt?.getTime() || Date.now()}"`,
      'Last-Modified': page.updatedAt?.toUTCString() || new Date().toUTCString(),
    });

    res.json(response);
  } catch (error) {
    console.error('Error loading custom page:', error);
    res.status(500).json({ 
      message: "Failed to load page" 
    });
  }
});

// Enhanced cache invalidation utilities with comprehensive caching
export const invalidatePublicSalonCache = (salonSlug: string, salonId?: string): void => {
  // Clear salon slug cache (existing siteResolver cache)
  invalidateSalonCache(salonSlug);
  
  // Clear comprehensive salon cache if salonId is provided
  if (salonId) {
    salonCache.invalidateAllSalonData(salonId, salonSlug);
  } else {
    // If we only have slug, try to invalidate what we can
    salonCache.invalidateSalon(salonSlug);
  }
  
  console.log(`🗑️ Comprehensive cache invalidated for salon: ${salonSlug}${salonId ? ` (ID: ${salonId})` : ''}`);
};

export { router as publicRoutes };