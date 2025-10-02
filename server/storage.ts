import {
  users,
  salons,
  services,
  bookings,
  bookingItems,
  customers,
  staffMembers,
  salonSites,
  salonPages,
  subscriptionPlans,
  globalSettings,
  salonCustomerAuth,
  type User,
  type UpsertUser,
  type Salon,
  type InsertSalon,
  type Service,
  type InsertService,
  type Booking,
  type InsertBooking,
  type BookingItem,
  type InsertBookingItem,
  type Customer,
  type InsertCustomer,
  type StaffMember,
  type InsertStaffMember,
  type SalonSite,
  type InsertSalonSite,
  type SalonPage,
  type InsertSalonPage,
  type SubscriptionPlan,
  type InsertSubscriptionPlan,
  type GlobalSettings,
  type InsertGlobalSettings,
  type SalonCustomerAuth,
  type InsertSalonCustomerAuth,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, count, sum, gte, lte, sql, gt, ne } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByStripeSubscriptionId(subscriptionId: string): Promise<User | undefined>;
  updateUserSubscriptionStatus(userId: string, subscriptionId: string | null): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  setUserPasswordHash(userId: string, passwordHash: string): Promise<void>;
  validateUserPassword(email: string, password: string): Promise<User | null>;
  
  // Salon operations
  createSalon(salon: InsertSalon): Promise<Salon>;
  getSalons(): Promise<Salon[]>;
  getSalonById(id: string): Promise<Salon | undefined>;
  getSalonBySlug(slug: string): Promise<Salon | undefined>;
  updateSalon(id: string, updates: Partial<InsertSalon>): Promise<Salon>;
  deleteSalon(id: string): Promise<void>;
  
  // Service operations
  createService(service: InsertService): Promise<Service>;
  getServicesBySalon(salonId: string): Promise<Service[]>;
  getServiceById(id: string): Promise<Service | undefined>;
  validateServiceBelongsToSalon(serviceId: string, salonId: string): Promise<boolean>;
  updateService(id: string, updates: Partial<InsertService>): Promise<Service>;
  deleteService(id: string): Promise<void>;
  
  // Booking operations
  createBooking(booking: InsertBooking & { salonId: string }): Promise<Booking>;
  getBookingsBySalon(salonId: string): Promise<Booking[]>;
  getAllBookings(): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | undefined>;
  getBookingsByCustomer(customerId: string): Promise<any[]>;
  updateBooking(id: string, updates: Partial<InsertBooking>): Promise<Booking>;
  getTodaysBookings(salonId: string): Promise<Booking[]>;
  getUpcomingBookings(salonId: string, days?: number): Promise<Booking[]>;
  getBookingsByDateRange(salonId: string, startDate: Date, endDate: Date): Promise<Booking[]>;
  getBookingsByStatus(salonId: string, status: string): Promise<Booking[]>;
  checkBookingConflict(salonId: string, appointmentDate: Date, duration: number, staffMemberId?: string): Promise<boolean>;
  createBookingWithConflictCheck(salonId: string, appointmentDate: Date, duration: number, staffMemberId: string, bookingData: InsertBooking & { salonId: string }): Promise<Booking>;
  
  // Multi-treatment booking operations
  createMultiTreatmentBooking(bookingData: InsertBooking & { salonId: string }, treatments: InsertBookingItem[]): Promise<Booking>;
  getBookingItems(bookingId: string): Promise<BookingItem[]>;
  createBookingItem(bookingItem: InsertBookingItem & { bookingId: string }): Promise<BookingItem>;
  checkMultiTreatmentConflicts(salonId: string, treatments: { startTime: Date; duration: number; staffMemberId?: string }[]): Promise<boolean>;
  
  // Customer operations
  createCustomer(customer: InsertCustomer & { salonId: string }): Promise<Customer>;
  updateCustomer(customerId: string, updates: Partial<InsertCustomer>): Promise<Customer>;
  getCustomersBySalon(salonId: string): Promise<Customer[]>;
  getCustomerByEmail(email: string, salonId: string): Promise<Customer | undefined>;
  
  // Salon Customer Authentication operations
  createSalonCustomerAuth(salonId: string, customerData: { email: string; password: string; firstName: string; lastName: string; phone?: string }): Promise<SalonCustomerAuth>;
  getSalonCustomerAuthByEmail(salonId: string, email: string): Promise<SalonCustomerAuth | undefined>;
  getSalonCustomerAuthById(salonId: string, customerId: string): Promise<SalonCustomerAuth | undefined>;
  updateSalonCustomerAuth(salonId: string, customerId: string, updates: Partial<{ firstName: string; lastName: string; phone?: string; isVerified: boolean }>): Promise<SalonCustomerAuth>;
  validateSalonCustomerPassword(salonId: string, email: string, password: string): Promise<SalonCustomerAuth | null>;
  updateSalonCustomerPassword(salonId: string, customerId: string, newPasswordHash: string): Promise<void>;
  setSalonCustomerResetToken(salonId: string, email: string, token: string, expires: Date): Promise<void>;
  getSalonCustomerByResetToken(token: string): Promise<SalonCustomerAuth | undefined>;
  clearSalonCustomerResetToken(salonId: string, customerId: string): Promise<void>;
  
  // Staff operations
  createStaffMember(staffMember: InsertStaffMember): Promise<StaffMember>;
  getStaffBySalon(salonId: string): Promise<StaffMember[]>;
  getStaffMemberById(id: string): Promise<StaffMember | undefined>;
  validateStaffBelongsToSalon(staffMemberId: string, salonId: string): Promise<boolean>;
  updateStaffMember(id: string, updates: Partial<InsertStaffMember>): Promise<StaffMember>;
  
  // Staff availability operations
  getStaffAvailability(staffId: string): Promise<any | undefined>;
  updateStaffAvailability(staffId: string, availability: any): Promise<any>;
  addStaffTimeOff(staffId: string, timeOff: any): Promise<void>;
  removeStaffTimeOff(staffId: string, date: string): Promise<void>;
  
  // Salon Site operations
  createSalonSite(salonId: string, salonSite: InsertSalonSite): Promise<SalonSite>;
  getSalonSiteBySalonId(salonId: string): Promise<SalonSite | undefined>;
  updateSalonSite(salonId: string, updates: Partial<InsertSalonSite>): Promise<SalonSite>;
  deleteSalonSite(salonId: string): Promise<void>;
  
  // Salon Page operations
  createSalonPage(salonId: string, salonPage: InsertSalonPage): Promise<SalonPage>;
  getSalonPagesBySalonId(salonId: string): Promise<SalonPage[]>;
  getSalonPageById(salonId: string, id: string): Promise<SalonPage | undefined>;
  getSalonPageBySlug(salonId: string, slug: string): Promise<SalonPage | undefined>;
  getPublishedSalonPageBySlug(salonId: string, slug: string): Promise<SalonPage | undefined>;
  updateSalonPage(salonId: string, id: string, updates: Partial<InsertSalonPage>): Promise<SalonPage>;
  deleteSalonPage(salonId: string, id: string): Promise<void>;
  
  // Subscription Plan operations
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlanById(id: string): Promise<SubscriptionPlan | undefined>;
  getSubscriptionPlanByTier(tier: string): Promise<SubscriptionPlan | undefined>;
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  updateSubscriptionPlan(id: string, updates: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan>;
  
  // Onboarding operations
  getSalonByOnboardingToken(token: string): Promise<Salon | undefined>;
  completeOnboarding(salonId: string): Promise<Salon>;
  
  // Analytics
  getPlatformStats(): Promise<{
    totalSalons: number;
    totalUsers: number;
    totalBookings: number;
    monthlyRevenue: number;
  }>;
  getSalonStats(salonId: string): Promise<{
    totalBookings: number;
    totalRevenue: number;
    totalCustomers: number;
  }>;
  getDashboardStats(salonId: string): Promise<{
    todaysBookings: number;
    weeklyRevenue: number;
    totalCustomers: number;
    totalStaff: number;
  }>;
  getWebsiteAnalytics(dateRange: string): Promise<{
    overview: {
      totalVisitors: number;
      visitorGrowth: number;
      pageViews: number;
      pageViewGrowth: number;
      avgSessionDuration: number;
      sessionGrowth: number;
      bounceRate: number;
      bounceGrowth: number;
    };
    traffic: {
      direct: number;
      organic: number;
      social: number;
      referral: number;
    };
    devices: {
      desktop: number;
      mobile: number;
      tablet: number;
    };
    topPages: Array<{
      page: string;
      views: number;
      uniqueViews: number;
      avgTime: string;
    }>;
    conversions: {
      totalBookings: number;
      bookingGrowth: number;
      conversionRate: number;
      conversionGrowth: number;
      revenue: number;
      revenueGrowth: number;
    };
  }>;
  getWebsiteOverviewStats(): Promise<{
    totalWebsites: number;
    activeWebsites: number;
    totalPageViews: number;
    totalBookings: number;
  }>;

  // Global Settings
  getGlobalSettings(): Promise<GlobalSettings | undefined>;
  updateGlobalSettings(settings: Partial<InsertGlobalSettings>, updatedBy: string): Promise<GlobalSettings>;
  resetGlobalSettings(updatedBy: string): Promise<GlobalSettings>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByStripeSubscriptionId(subscriptionId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.stripeSubscriptionId, subscriptionId));
    return user;
  }

  async updateUserSubscriptionStatus(userId: string, subscriptionId: string | null): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        stripeSubscriptionId: subscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) {
      throw new Error("User not found");
    }
    
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async setUserPasswordHash(userId: string, passwordHash: string): Promise<void> {
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async validateUserPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user || !user.passwordHash) return null;
    
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return null;
    
    return user;
  }

  // Salon operations
  async createSalon(salon: InsertSalon): Promise<Salon> {
    const [newSalon] = await db.insert(salons).values(salon).returning();
    return newSalon;
  }

  async getSalons(): Promise<Salon[]> {
    return await db.select().from(salons).orderBy(desc(salons.createdAt));
  }

  async getSalonById(id: string): Promise<Salon | undefined> {
    const [salon] = await db.select().from(salons).where(eq(salons.id, id));
    return salon;
  }

  async getSalonBySlug(slug: string): Promise<Salon | undefined> {
    const [salon] = await db.select().from(salons).where(eq(salons.slug, slug));
    return salon;
  }

  async updateSalon(id: string, updates: Partial<InsertSalon>): Promise<Salon> {
    const [updatedSalon] = await db
      .update(salons)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(salons.id, id))
      .returning();
    return updatedSalon;
  }

  async deleteSalon(id: string): Promise<void> {
    await db.delete(salons).where(eq(salons.id, id));
  }

  // Onboarding operations
  async getSalonByOnboardingToken(token: string): Promise<Salon | undefined> {
    const [salon] = await db
      .select()
      .from(salons)
      .where(and(
        eq(salons.onboardingToken, token),
        eq(salons.onboardingCompleted, false),
        gt(salons.onboardingExpiresAt, new Date())
      ));
    return salon;
  }

  async completeOnboarding(salonId: string): Promise<Salon> {
    const [salon] = await db
      .update(salons)
      .set({
        onboardingCompleted: true,
        onboardingToken: null,
        onboardingExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(salons.id, salonId))
      .returning();
    
    if (!salon) {
      throw new Error("Salon not found");
    }
    
    // Auto-provision salon owner as staff member (for solo salon owners who provide services)
    if (salon.ownerId) {
      // Check if owner is already a staff member
      const existingStaffMember = await db
        .select({ id: staffMembers.id })
        .from(staffMembers)
        .where(and(
          eq(staffMembers.userId, salon.ownerId),
          eq(staffMembers.salonId, salonId)
        ))
        .limit(1);
      
      // Only create if not already exists
      if (!existingStaffMember.length) {
        await db.insert(staffMembers).values({
          userId: salon.ownerId,
          salonId: salonId,
          specialties: [], // Can be updated later
          workingHours: null, // Will default to salon business hours
          isActive: true,
        });
      }
    }
    
    return salon;
  }

  // Service operations
  async createService(service: InsertService): Promise<Service> {
    const [newService] = await db.insert(services).values(service).returning();
    return newService;
  }

  async getServicesBySalon(salonId: string): Promise<Service[]> {
    return await db
      .select()
      .from(services)
      .where(and(eq(services.salonId, salonId), eq(services.isActive, true)))
      .orderBy(services.name);
  }

  async getServiceById(id: string): Promise<Service | undefined> {
    const [service] = await db.select().from(services).where(eq(services.id, id));
    return service;
  }

  async validateServiceBelongsToSalon(serviceId: string, salonId: string): Promise<boolean> {
    const [service] = await db
      .select({ id: services.id })
      .from(services)
      .where(and(
        eq(services.id, serviceId),
        eq(services.salonId, salonId),
        eq(services.isActive, true)
      ))
      .limit(1);
    return !!service;
  }

  async updateService(id: string, updates: Partial<InsertService>): Promise<Service> {
    const [updatedService] = await db
      .update(services)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(services.id, id))
      .returning();
    return updatedService;
  }

  async deleteService(id: string): Promise<void> {
    await db.update(services).set({ isActive: false }).where(eq(services.id, id));
  }

  // Booking operations
  async createBooking(booking: InsertBooking & { salonId: string }): Promise<Booking> {
    const [newBooking] = await db.insert(bookings).values([booking]).returning();
    return newBooking;
  }

  async getBookingsBySalon(salonId: string): Promise<Booking[]> {
    return await db
      .select()
      .from(bookings)
      .where(eq(bookings.salonId, salonId))
      .orderBy(desc(bookings.appointmentDate));
  }

  async getAllBookings(): Promise<Booking[]> {
    return await db
      .select()
      .from(bookings)
      .orderBy(desc(bookings.appointmentDate));
  }

  async getBookingById(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking;
  }

  async getBookingsByCustomer(customerId: string): Promise<any[]> {
    const customerBookings = await db
      .select({
        booking: bookings,
        service: services,
        staff: staffMembers,
        customer: customers,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(staffMembers, eq(bookings.staffMemberId, staffMembers.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(bookings.customerId, customerId))
      .orderBy(desc(bookings.appointmentDate));

    return customerBookings.map(row => ({
      ...row.booking,
      service: row.service,
      staff: row.staff,
      customer: row.customer,
    }));
  }

  async updateBooking(id: string, updates: Partial<InsertBooking>): Promise<Booking> {
    const [updatedBooking] = await db
      .update(bookings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();
    return updatedBooking;
  }

  async getTodaysBookings(salonId: string): Promise<Booking[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, today),
          lte(bookings.appointmentDate, tomorrow)
        )
      )
      .orderBy(bookings.appointmentDate);
  }

  async getUpcomingBookings(salonId: string, days: number = 7): Promise<Booking[]> {
    const now = new Date();
    const future = new Date();
    future.setDate(future.getDate() + days);
    
    return await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, now),
          lte(bookings.appointmentDate, future)
        )
      )
      .orderBy(bookings.appointmentDate);
  }

  async getBookingsByDateRange(salonId: string, startDate: Date, endDate: Date): Promise<Booking[]> {
    return await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, startDate),
          lte(bookings.appointmentDate, endDate)
        )
      )
      .orderBy(bookings.appointmentDate);
  }

  async getBookingsByStatus(salonId: string, status: string): Promise<Booking[]> {
    return await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          eq(bookings.status, status as any)
        )
      )
      .orderBy(desc(bookings.appointmentDate));
  }

  async checkBookingConflict(salonId: string, appointmentDate: Date, duration: number, staffMemberId?: string): Promise<boolean> {
    // Calculate the start and end times for the proposed booking
    const proposedStart = new Date(appointmentDate);
    const proposedEnd = new Date(appointmentDate.getTime() + duration * 60 * 1000);

    // Query conditions for overlap detection
    const baseConditions = [
      eq(bookings.salonId, salonId),
      // Only check confirmed and pending bookings (not cancelled or completed)
      sql`${bookings.status} IN ('confirmed', 'pending')`
    ];

    // If staff member is specified, only check conflicts for that staff member
    if (staffMemberId) {
      baseConditions.push(eq(bookings.staffMemberId, staffMemberId));
    }

    // Get all bookings on the same day to check for overlaps
    const dayStart = new Date(appointmentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(appointmentDate);
    dayEnd.setHours(23, 59, 59, 999);

    const existingBookings = await db
      .select({
        appointmentDate: bookings.appointmentDate,
        duration: bookings.duration
      })
      .from(bookings)
      .where(
        and(
          ...baseConditions,
          gte(bookings.appointmentDate, dayStart),
          lte(bookings.appointmentDate, dayEnd)
        )
      );

    // Check for time overlaps with existing bookings
    for (const booking of existingBookings) {
      const existingStart = new Date(booking.appointmentDate);
      const duration = booking.duration || 0; // Handle nullable duration
      const existingEnd = new Date(booking.appointmentDate.getTime() + duration * 60 * 1000);

      // Check if the proposed booking overlaps with this existing booking
      // Overlap exists if: proposed_start < existing_end AND proposed_end > existing_start
      if (proposedStart < existingEnd && proposedEnd > existingStart) {
        return true; // Conflict found
      }
    }

    return false; // No conflicts
  }

  // Customer operations
  async createCustomer(customer: InsertCustomer & { salonId: string }): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values([customer]).returning();
    return newCustomer;
  }

  async updateCustomer(customerId: string, updates: Partial<InsertCustomer>): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set(updates)
      .where(eq(customers.id, customerId))
      .returning();
    return updatedCustomer;
  }

  async getCustomersBySalon(salonId: string): Promise<Customer[]> {
    return await db
      .select()
      .from(customers)
      .where(eq(customers.salonId, salonId))
      .orderBy(desc(customers.createdAt));
  }

  async getCustomerByEmail(email: string, salonId: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.email, email), eq(customers.salonId, salonId)));
    return customer;
  }

  // Salon Customer Authentication operations
  async createSalonCustomerAuth(salonId: string, customerData: { email: string; password: string; firstName: string; lastName: string; phone?: string }) {
    const passwordHash = await bcrypt.hash(customerData.password, 10);
    const [newCustomer] = await db.insert(salonCustomerAuth).values({
      salonId,
      email: customerData.email,
      passwordHash,
      firstName: customerData.firstName,
      lastName: customerData.lastName,
      phone: customerData.phone,
    }).returning();
    return newCustomer;
  }

  async getSalonCustomerAuthByEmail(salonId: string, email: string) {
    const [customer] = await db
      .select()
      .from(salonCustomerAuth)
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.email, email)));
    return customer;
  }

  async getSalonCustomerAuthById(salonId: string, customerId: string) {
    const [customer] = await db
      .select()
      .from(salonCustomerAuth)
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.id, customerId)));
    return customer;
  }

  async updateSalonCustomerAuth(salonId: string, customerId: string, updates: Partial<{ firstName: string; lastName: string; phone?: string; isVerified: boolean }>) {
    const [updatedCustomer] = await db
      .update(salonCustomerAuth)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.id, customerId)))
      .returning();
    return updatedCustomer;
  }

  async validateSalonCustomerPassword(salonId: string, email: string, password: string) {
    const customer = await this.getSalonCustomerAuthByEmail(salonId, email);
    if (!customer) return null;
    
    const isValid = await bcrypt.compare(password, customer.passwordHash);
    if (!isValid) return null;
    
    // Update last login
    await db
      .update(salonCustomerAuth)
      .set({ lastLoginAt: new Date() })
      .where(eq(salonCustomerAuth.id, customer.id));
    
    return customer;
  }

  async updateSalonCustomerPassword(salonId: string, customerId: string, newPasswordHash: string): Promise<void> {
    await db
      .update(salonCustomerAuth)
      .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.id, customerId)));
  }

  async setSalonCustomerResetToken(salonId: string, email: string, token: string, expires: Date): Promise<void> {
    await db
      .update(salonCustomerAuth)
      .set({ resetPasswordToken: token, resetPasswordExpires: expires, updatedAt: new Date() })
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.email, email)));
  }

  async getSalonCustomerByResetToken(token: string) {
    const [customer] = await db
      .select()
      .from(salonCustomerAuth)
      .where(and(
        eq(salonCustomerAuth.resetPasswordToken, token),
        gt(salonCustomerAuth.resetPasswordExpires, new Date())
      ));
    return customer;
  }

  async clearSalonCustomerResetToken(salonId: string, customerId: string): Promise<void> {
    await db
      .update(salonCustomerAuth)
      .set({ resetPasswordToken: null, resetPasswordExpires: null, updatedAt: new Date() })
      .where(and(eq(salonCustomerAuth.salonId, salonId), eq(salonCustomerAuth.id, customerId)));
  }

  // Staff operations
  async createStaffMember(staffMember: InsertStaffMember): Promise<StaffMember> {
    const [newStaffMember] = await db.insert(staffMembers).values(staffMember).returning();
    return newStaffMember;
  }

  async getStaffBySalon(salonId: string): Promise<(StaffMember & { user: Pick<User, 'firstName' | 'lastName' | 'profileImageUrl'> })[]> {
    const result = await db
      .select({
        id: staffMembers.id,
        userId: staffMembers.userId,
        salonId: staffMembers.salonId,
        specialties: staffMembers.specialties,
        workingHours: staffMembers.workingHours,
        isActive: staffMembers.isActive,
        createdAt: staffMembers.createdAt,
        updatedAt: staffMembers.updatedAt,
        user: {
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
        }
      })
      .from(staffMembers)
      .innerJoin(users, eq(staffMembers.userId, users.id))
      .where(and(
        eq(staffMembers.salonId, salonId),
        eq(staffMembers.isActive, true),
        ne(users.role, 'super_admin') // Exclude platform admins from salon staff
      ))
      .orderBy(staffMembers.createdAt);
    
    return result;
  }

  async getStaffMemberById(id: string): Promise<StaffMember | undefined> {
    const [staffMember] = await db.select().from(staffMembers).where(eq(staffMembers.id, id));
    return staffMember;
  }

  async validateStaffBelongsToSalon(staffMemberId: string, salonId: string): Promise<boolean> {
    const [staffMember] = await db
      .select({ id: staffMembers.id })
      .from(staffMembers)
      .where(and(
        eq(staffMembers.id, staffMemberId),
        eq(staffMembers.salonId, salonId),
        eq(staffMembers.isActive, true)
      ))
      .limit(1);
    return !!staffMember;
  }

  async updateStaffMember(id: string, updates: Partial<InsertStaffMember>): Promise<StaffMember> {
    const [updatedStaffMember] = await db
      .update(staffMembers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(staffMembers.id, id))
      .returning();
    return updatedStaffMember;
  }

  // Salon Site operations
  async createSalonSite(salonId: string, salonSite: InsertSalonSite): Promise<SalonSite> {
    const [newSalonSite] = await db.insert(salonSites).values({ ...salonSite, salonId }).returning();
    return newSalonSite;
  }

  async getSalonSiteBySalonId(salonId: string): Promise<SalonSite | undefined> {
    const [salonSite] = await db.select().from(salonSites).where(eq(salonSites.salonId, salonId));
    return salonSite;
  }

  async updateSalonSite(salonId: string, updates: Partial<InsertSalonSite>): Promise<SalonSite> {
    const [updatedSalonSite] = await db
      .update(salonSites)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(salonSites.salonId, salonId))
      .returning();
    return updatedSalonSite;
  }

  async deleteSalonSite(salonId: string): Promise<void> {
    await db.delete(salonSites).where(eq(salonSites.salonId, salonId));
  }

  // Salon Page operations
  async createSalonPage(salonId: string, salonPage: InsertSalonPage): Promise<SalonPage> {
    const [newSalonPage] = await db.insert(salonPages).values({ ...salonPage, salonId }).returning();
    return newSalonPage;
  }

  async getSalonPagesBySalonId(salonId: string): Promise<SalonPage[]> {
    return await db
      .select()
      .from(salonPages)
      .where(eq(salonPages.salonId, salonId))
      .orderBy(desc(salonPages.createdAt));
  }

  async getSalonPageById(salonId: string, id: string): Promise<SalonPage | undefined> {
    const [salonPage] = await db
      .select()
      .from(salonPages)
      .where(and(eq(salonPages.salonId, salonId), eq(salonPages.id, id)));
    return salonPage;
  }

  async getSalonPageBySlug(salonId: string, slug: string): Promise<SalonPage | undefined> {
    const [salonPage] = await db
      .select()
      .from(salonPages)
      .where(and(eq(salonPages.salonId, salonId), eq(salonPages.slug, slug)));
    return salonPage;
  }

  async getPublishedSalonPageBySlug(salonId: string, slug: string): Promise<SalonPage | undefined> {
    const [salonPage] = await db
      .select()
      .from(salonPages)
      .where(
        and(
          eq(salonPages.salonId, salonId),
          eq(salonPages.slug, slug),
          eq(salonPages.isPublished, true)
        )
      );
    return salonPage;
  }

  async updateSalonPage(salonId: string, id: string, updates: Partial<InsertSalonPage>): Promise<SalonPage> {
    const [updatedSalonPage] = await db
      .update(salonPages)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(salonPages.salonId, salonId), eq(salonPages.id, id)))
      .returning();
    return updatedSalonPage;
  }

  async deleteSalonPage(salonId: string, id: string): Promise<void> {
    await db
      .delete(salonPages)
      .where(and(eq(salonPages.salonId, salonId), eq(salonPages.id, id)));
  }

  // Analytics
  async getPlatformStats(): Promise<{
    totalSalons: number;
    totalUsers: number;
    totalBookings: number;
    monthlyRevenue: number;
  }> {
    const [salonCount] = await db.select({ count: count() }).from(salons);
    const [userCount] = await db.select({ count: count() }).from(users);
    const [bookingCount] = await db.select({ count: count() }).from(bookings);
    
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);
    
    const [revenueResult] = await db
      .select({ total: sum(bookings.commissionAmount) })
      .from(bookings)
      .where(eq(bookings.status, "completed"));

    return {
      totalSalons: salonCount.count,
      totalUsers: userCount.count,
      totalBookings: bookingCount.count,
      monthlyRevenue: Number(revenueResult.total) || 0,
    };
  }

  async getSalonStats(salonId: string): Promise<{
    totalBookings: number;
    totalRevenue: number;
    totalCustomers: number;
  }> {
    const [bookingCount] = await db
      .select({ count: count() })
      .from(bookings)
      .where(eq(bookings.salonId, salonId));
    
    const [revenueResult] = await db
      .select({ total: sum(bookings.totalPrice) })
      .from(bookings)
      .where(and(eq(bookings.salonId, salonId), eq(bookings.status, "completed")));
    
    const [customerCount] = await db
      .select({ count: count() })
      .from(customers)
      .where(eq(customers.salonId, salonId));

    return {
      totalBookings: bookingCount.count,
      totalRevenue: Number(revenueResult.total) || 0,
      totalCustomers: customerCount.count,
    };
  }

  async getSalonMonthlyRevenue(salonId: string): Promise<number> {
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);
    
    const [revenueResult] = await db
      .select({ total: sum(bookings.totalPrice) })
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, currentMonth),
          eq(bookings.status, "completed")
        )
      );

    return Number(revenueResult.total) || 0;
  }

  async getDashboardStats(salonId: string): Promise<{
    todaysBookings: number;
    weeklyRevenue: number;
    totalCustomers: number;
    totalStaff: number;
  }> {
    // Today's bookings count
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const [todaysBookingCount] = await db
      .select({ count: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, today),
          lte(bookings.appointmentDate, tomorrow)
        )
      );
    
    // Weekly revenue
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const [weeklyRevenueResult] = await db
      .select({ total: sum(bookings.totalPrice) })
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          gte(bookings.appointmentDate, weekAgo),
          eq(bookings.status, "completed")
        )
      );
    
    // Total customers
    const [customerCount] = await db
      .select({ count: count() })
      .from(customers)
      .where(eq(customers.salonId, salonId));
    
    // Total staff
    const [staffCount] = await db
      .select({ count: count() })
      .from(staffMembers)
      .where(and(eq(staffMembers.salonId, salonId), eq(staffMembers.isActive, true)));
    
    return {
      todaysBookings: todaysBookingCount.count,
      weeklyRevenue: Number(weeklyRevenueResult.total) || 0,
      totalCustomers: customerCount.count,
      totalStaff: staffCount.count,
    };
  }

  // CONCURRENCY FIX: Atomic booking creation with conflict checking
  async createBookingWithConflictCheck(
    salonId: string, 
    appointmentDate: Date, 
    duration: number, 
    staffMemberId: string, 
    bookingData: InsertBooking & { salonId: string }
  ): Promise<Booking> {
    return await db.transaction(async (tx) => {
      // Re-check for conflicts within the transaction to prevent race conditions
      const hasConflict = await this.checkBookingConflictInTransaction(
        tx,
        salonId,
        appointmentDate,
        duration,
        staffMemberId
      );

      if (hasConflict) {
        throw new Error('BOOKING_CONFLICT');
      }

      // Create the booking within the transaction
      const [newBooking] = await tx.insert(bookings).values([bookingData]).returning();
      return newBooking;
    });
  }

  // Helper method for conflict checking within a transaction
  private async checkBookingConflictInTransaction(
    tx: any,
    salonId: string,
    appointmentDate: Date,
    duration: number,
    staffMemberId: string
  ): Promise<boolean> {
    const proposedStart = new Date(appointmentDate);
    const proposedEnd = new Date(appointmentDate.getTime() + duration * 60 * 1000);

    const dayStart = new Date(appointmentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(appointmentDate);
    dayEnd.setHours(23, 59, 59, 999);

    const existingBookings = await tx
      .select({
        appointmentDate: bookings.appointmentDate,
        duration: bookings.duration
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.salonId, salonId),
          eq(bookings.staffMemberId, staffMemberId),
          sql`${bookings.status} IN ('confirmed', 'pending')`,
          gte(bookings.appointmentDate, dayStart),
          lte(bookings.appointmentDate, dayEnd)
        )
      );

    for (const booking of existingBookings) {
      const existingStart = new Date(booking.appointmentDate);
      const duration = booking.duration || 0; // Handle nullable duration
      const existingEnd = new Date(booking.appointmentDate.getTime() + duration * 60 * 1000);

      if (proposedStart < existingEnd && proposedEnd > existingStart) {
        return true;
      }
    }

    return false;
  }

  // Multi-treatment booking operations
  async createMultiTreatmentBooking(
    bookingData: InsertBooking & { salonId: string }, 
    treatments: InsertBookingItem[]
  ): Promise<Booking> {
    return await db.transaction(async (tx) => {
      // Check conflicts for all treatments first
      const conflicts = await this.checkMultiTreatmentConflicts(
        bookingData.salonId,
        treatments.map(t => ({
          startTime: t.startTime,
          duration: t.duration,
          staffMemberId: t.staffMemberId || undefined // Convert null to undefined
        }))
      );

      if (conflicts) {
        throw new Error('MULTI_TREATMENT_BOOKING_CONFLICT');
      }

      // Calculate total duration and price
      const totalDuration = treatments.reduce((sum, t) => sum + t.duration, 0);
      const totalPrice = treatments.reduce((sum, t) => sum + parseFloat(t.price.toString()), 0);

      // Create the main booking with multi-treatment flag
      const mainBooking = {
        ...bookingData,
        isMultiTreatment: true,
        totalDuration,
        totalPrice: totalPrice.toString(),
        // For multi-treatment, we don't set single service/staff fields
        serviceId: null,
        staffMemberId: null,
        duration: null
      };

      const [newBooking] = await tx.insert(bookings).values([mainBooking]).returning();

      // Create individual booking items
      const bookingItemsData = treatments.map((treatment, index) => ({
        ...treatment,
        bookingId: newBooking.id,
        sortOrder: index
      }));

      await tx.insert(bookingItems).values(bookingItemsData);

      return newBooking;
    });
  }

  async getBookingItems(bookingId: string): Promise<BookingItem[]> {
    return await db
      .select()
      .from(bookingItems)
      .where(eq(bookingItems.bookingId, bookingId))
      .orderBy(bookingItems.sortOrder);
  }

  async createBookingItem(bookingItem: InsertBookingItem & { bookingId: string }): Promise<BookingItem> {
    const [newBookingItem] = await db.insert(bookingItems).values([bookingItem]).returning();
    return newBookingItem;
  }

  async checkMultiTreatmentConflicts(
    salonId: string, 
    treatments: { startTime: Date; duration: number; staffMemberId?: string }[]
  ): Promise<boolean> {
    // Check for conflicts within the treatment cart itself
    for (let i = 0; i < treatments.length; i++) {
      const treatment1 = treatments[i];
      if (!treatment1.staffMemberId) continue;
      
      for (let j = i + 1; j < treatments.length; j++) {
        const treatment2 = treatments[j];
        if (!treatment2.staffMemberId || treatment1.staffMemberId !== treatment2.staffMemberId) continue;
        
        // Check if treatments for same staff overlap
        const start1 = new Date(treatment1.startTime);
        const end1 = new Date(start1.getTime() + treatment1.duration * 60 * 1000);
        const start2 = new Date(treatment2.startTime);
        const end2 = new Date(start2.getTime() + treatment2.duration * 60 * 1000);
        
        if (start1 < end2 && end1 > start2) {
          return true; // Overlap found within cart
        }
      }
    }
    
    // Check each treatment against existing bookings and booking items
    for (const treatment of treatments) {
      if (!treatment.staffMemberId) continue;
      
      // Check against legacy single-treatment bookings
      const legacyConflict = await this.checkBookingConflict(
        salonId,
        treatment.startTime,
        treatment.duration,
        treatment.staffMemberId
      );
      
      if (legacyConflict) {
        return true;
      }
      
      // Check against existing booking items
      const itemConflict = await this.checkBookingItemConflict(
        salonId,
        treatment.startTime,
        treatment.duration,
        treatment.staffMemberId
      );
      
      if (itemConflict) {
        return true;
      }
    }
    
    return false;
  }

  // New method to check conflicts against booking items
  private async checkBookingItemConflict(
    salonId: string,
    appointmentDate: Date,
    duration: number,
    staffMemberId: string
  ): Promise<boolean> {
    const proposedStart = new Date(appointmentDate);
    const proposedEnd = new Date(appointmentDate.getTime() + duration * 60 * 1000);

    // Get all booking items on the same day for this staff member
    const dayStart = new Date(appointmentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(appointmentDate);
    dayEnd.setHours(23, 59, 59, 999);

    const existingItems = await db
      .select({
        startTime: bookingItems.startTime,
        duration: bookingItems.duration,
        bookingStatus: bookings.status
      })
      .from(bookingItems)
      .innerJoin(bookings, eq(bookingItems.bookingId, bookings.id))
      .where(
        and(
          eq(bookings.salonId, salonId),
          eq(bookingItems.staffMemberId, staffMemberId),
          sql`${bookings.status} IN ('confirmed', 'pending')`,
          gte(bookingItems.startTime, dayStart),
          lte(bookingItems.startTime, dayEnd)
        )
      );

    // Check for time overlaps with existing booking items
    for (const item of existingItems) {
      const existingStart = new Date(item.startTime);
      const existingEnd = new Date(item.startTime.getTime() + item.duration * 60 * 1000);

      // Check if the proposed booking overlaps with this existing item
      if (proposedStart < existingEnd && proposedEnd > existingStart) {
        return true; // Conflict found
      }
    }

    return false; // No conflicts
  }

  // Subscription Plan operations
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.sortOrder);
  }

  async getSubscriptionPlanById(id: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, id));
    return plan;
  }

  async getSubscriptionPlanByTier(tier: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(and(
        eq(subscriptionPlans.tier, tier as "basic" | "professional" | "enterprise"),
        eq(subscriptionPlans.isActive, true)
      ));
    return plan;
  }

  async createSubscriptionPlan(planData: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [plan] = await db
      .insert(subscriptionPlans)
      .values([planData])
      .returning();
    return plan;
  }

  async updateSubscriptionPlan(id: string, updates: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan> {
    const [plan] = await db
      .update(subscriptionPlans)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptionPlans.id, id))
      .returning();
    
    if (!plan) {
      throw new Error("Subscription plan not found");
    }
    
    return plan;
  }

  // Staff availability operations
  async getStaffAvailability(staffId: string): Promise<any | undefined> {
    const staff = await this.getStaffMemberById(staffId);
    if (!staff) return undefined;

    // Extract availability data from the staff member's workingHours field
    const availability = {
      usesSalonHours: true,
      workingHours: staff.workingHours || {},
      breaks: {},
      timeOff: []
    };

    return availability;
  }

  async updateStaffAvailability(staffId: string, availability: any): Promise<any> {
    // Update the staff member's workingHours field with the new availability data
    const updatedStaff = await this.updateStaffMember(staffId, {
      workingHours: availability.workingHours || {}
    });

    return {
      usesSalonHours: availability.usesSalonHours ?? true,
      workingHours: updatedStaff.workingHours,
      breaks: availability.breaks || {},
      timeOff: availability.timeOff || []
    };
  }

  async addStaffTimeOff(staffId: string, timeOff: any): Promise<void> {
    // For now, we'll store time-off in the workingHours field as a simple implementation
    // In a production system, you'd want a separate timeOff table
    const currentAvailability = await this.getStaffAvailability(staffId);
    if (currentAvailability) {
      const updatedTimeOff = [...(currentAvailability.timeOff || []), timeOff];
      await this.updateStaffAvailability(staffId, {
        ...currentAvailability,
        timeOff: updatedTimeOff
      });
    }
  }

  async removeStaffTimeOff(staffId: string, date: string): Promise<void> {
    // Remove time-off entry for the specified date
    const currentAvailability = await this.getStaffAvailability(staffId);
    if (currentAvailability) {
      const updatedTimeOff = (currentAvailability.timeOff || []).filter((entry: any) => entry.date !== date);
      await this.updateStaffAvailability(staffId, {
        ...currentAvailability,
        timeOff: updatedTimeOff
      });
    }
  }

  // Website Analytics
  async getWebsiteAnalytics(dateRange: string): Promise<{
    overview: {
      totalVisitors: number;
      visitorGrowth: number;
      pageViews: number;
      pageViewGrowth: number;
      avgSessionDuration: number;
      sessionGrowth: number;
      bounceRate: number;
      bounceGrowth: number;
    };
    traffic: {
      direct: number;
      organic: number;
      social: number;
      referral: number;
    };
    devices: {
      desktop: number;
      mobile: number;
      tablet: number;
    };
    topPages: Array<{
      page: string;
      views: number;
      uniqueViews: number;
      avgTime: string;
    }>;
    conversions: {
      totalBookings: number;
      bookingGrowth: number;
      conversionRate: number;
      conversionGrowth: number;
      revenue: number;
      revenueGrowth: number;
    };
  }> {
    // For now, return mock data based on actual salon data
    // In a real implementation, this would aggregate actual analytics data
    const totalBookings = await this.getAllBookings();
    const totalSalons = await this.getSalons();
    const activeSalons = totalSalons.filter(s => s.status === 'active');
    
    // Calculate actual metrics from salon data
    const totalBookingsCount = totalBookings.length;
    const totalRevenue = totalBookings.reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0);
    
    return {
      overview: {
        totalVisitors: Math.floor(totalBookingsCount * 8.5), // Estimate visitors
        visitorGrowth: 12.5,
        pageViews: Math.floor(totalBookingsCount * 15.2), // Estimate page views
        pageViewGrowth: 8.2,
        avgSessionDuration: 204, // 3m 24s in seconds
        sessionGrowth: 5.1,
        bounceRate: 42.3,
        bounceGrowth: -2.4,
      },
      traffic: {
        direct: 45.2,
        organic: 32.1,
        social: 15.7,
        referral: 7.0,
      },
      devices: {
        desktop: 52.8,
        mobile: 39.2,
        tablet: 8.0,
      },
      topPages: [
        { page: "/", views: Math.floor(totalBookingsCount * 0.64), uniqueViews: Math.floor(totalBookingsCount * 0.51), avgTime: "2m 45s" },
        { page: "/services", views: Math.floor(totalBookingsCount * 0.38), uniqueViews: Math.floor(totalBookingsCount * 0.30), avgTime: "3m 12s" },
        { page: "/booking", views: Math.floor(totalBookingsCount * 0.28), uniqueViews: Math.floor(totalBookingsCount * 0.23), avgTime: "4m 23s" },
        { page: "/about", views: Math.floor(totalBookingsCount * 0.22), uniqueViews: Math.floor(totalBookingsCount * 0.17), avgTime: "2m 18s" },
        { page: "/contact", views: Math.floor(totalBookingsCount * 0.15), uniqueViews: Math.floor(totalBookingsCount * 0.12), avgTime: "1m 52s" },
        { page: "/gallery", views: Math.floor(totalBookingsCount * 0.11), uniqueViews: Math.floor(totalBookingsCount * 0.09), avgTime: "3m 45s" },
      ],
      conversions: {
        totalBookings: totalBookingsCount,
        bookingGrowth: 18.2,
        conversionRate: 6.8,
        conversionGrowth: 0.8,
        revenue: totalRevenue,
        revenueGrowth: 22.4,
      },
    };
  }

  async getWebsiteOverviewStats(): Promise<{
    totalWebsites: number;
    activeWebsites: number;
    totalPageViews: number;
    totalBookings: number;
  }> {
    const totalSalons = await this.getSalons();
    const activeSalons = totalSalons.filter(s => s.status === 'active');
    const totalBookings = await this.getAllBookings();
    
    return {
      totalWebsites: totalSalons.length,
      activeWebsites: activeSalons.length,
      totalPageViews: Math.floor(totalBookings.length * 15.2), // Estimate
      totalBookings: totalBookings.length,
    };
  }

  // Global Settings
  async getGlobalSettings(): Promise<GlobalSettings | undefined> {
    const [settings] = await db.select().from(globalSettings).limit(1);
    
    // If no settings exist, create default ones
    if (!settings) {
      const defaultSettings: InsertGlobalSettings = {
        platformName: "BeautyHub Platform",
        platformDescription: "Multi-salon beauty platform for seamless bookings and management",
        defaultTimezone: "Europe/London",
        defaultCurrency: "GBP",
        defaultTemplate: "default",
        defaultColors: {
          primary: "#f97316",
          secondary: "#f3f4f6",
          accent: "#3b82f6",
        },
        enableTwoFactor: false,
        sessionTimeout: 120,
        passwordMinLength: 8,
        requirePasswordComplexity: true,
        enableCaching: true,
        enableCompression: true,
        enableCDN: false,
        maxUploadSize: 10,
        fromName: "BeautyHub Platform",
        fromEmail: "noreply@beautyhub.com",
        enableEmailNotifications: true,
        enableAnalytics: true,
        enableHeatmaps: false,
        enableErrorTracking: true,
        dataRetentionDays: 365,
      };
      
      const [newSettings] = await db.insert(globalSettings).values(defaultSettings).returning();
      return newSettings;
    }
    
    return settings;
  }

  async updateGlobalSettings(settingsData: Partial<InsertGlobalSettings>, updatedBy: string): Promise<GlobalSettings> {
    // First ensure settings exist
    const currentSettings = await this.getGlobalSettings();
    
    const [updatedSettings] = await db
      .update(globalSettings)
      .set({ 
        ...settingsData, 
        updatedAt: new Date(),
        updatedBy 
      })
      .where(eq(globalSettings.id, currentSettings!.id))
      .returning();
    
    if (!updatedSettings) {
      throw new Error("Failed to update global settings");
    }
    
    return updatedSettings;
  }

  async resetGlobalSettings(updatedBy: string): Promise<GlobalSettings> {
    // Reset to default values
    const defaultSettings: Partial<InsertGlobalSettings> = {
      platformName: "BeautyHub Platform",
      platformDescription: "Multi-salon beauty platform for seamless bookings and management",
      defaultTimezone: "Europe/London",
      defaultCurrency: "GBP",
      defaultTemplate: "default",
      defaultColors: {
        primary: "#f97316",
        secondary: "#f3f4f6",
        accent: "#3b82f6",
      },
      enableTwoFactor: false,
      sessionTimeout: 120,
      passwordMinLength: 8,
      requirePasswordComplexity: true,
      enableCaching: true,
      enableCompression: true,
      enableCDN: false,
      maxUploadSize: 10,
      fromName: "BeautyHub Platform",
      fromEmail: "noreply@beautyhub.com",
      enableEmailNotifications: true,
      enableAnalytics: true,
      enableHeatmaps: false,
      enableErrorTracking: true,
      dataRetentionDays: 365,
    };
    
    return this.updateGlobalSettings(defaultSettings, updatedBy);
  }
}

export const storage = new DatabaseStorage();
