import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  json,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
  decimal,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enums
export const userRoleEnum = pgEnum("user_role", ["super_admin", "salon_admin", "staff_member", "customer"]);
export const paymentModelEnum = pgEnum("payment_model", ["subscription", "commission", "hybrid"]);
export const salonStatusEnum = pgEnum("salon_status", ["active", "pending", "suspended"]);
export const bookingStatusEnum = pgEnum("booking_status", ["confirmed", "pending", "pending_payment", "cancelled", "completed"]);
export const pageTypeEnum = pgEnum("page_type", ["home", "services", "about", "booking", "custom"]);
export const planTierEnum = pgEnum("plan_tier", ["basic", "professional", "enterprise"]);
export const billingIntervalEnum = pgEnum("billing_interval", ["monthly", "annually"]);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  passwordHash: varchar("password_hash"), // For local authentication (nullable for OIDC users)
  role: userRoleEnum("role").notNull().default("customer"),
  salonId: uuid("salon_id"), // References salons.id - defined separately to avoid circular ref
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Salons table
export const salons = pgTable("salons", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  customDomain: varchar("custom_domain", { length: 255 }),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  email: varchar("email").notNull(),
  phone: varchar("phone"),
  address: text("address"),
  description: text("description"),
  logoUrl: varchar("logo_url"),
  bannerUrl: varchar("banner_url"),
  primaryColor: varchar("primary_color").default("#f97316"),
  secondaryColor: varchar("secondary_color").default("#f3f4f6"),
  paymentModel: paymentModelEnum("payment_model").notNull().default("commission"),
  subscriptionFee: decimal("subscription_fee", { precision: 10, scale: 2 }),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("5.00"),
  status: salonStatusEnum("status").notNull().default("pending"),
  settings: jsonb("settings"),
  // Onboarding fields
  onboardingToken: varchar("onboarding_token", { length: 255 }),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  onboardingExpiresAt: timestamp("onboarding_expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Services table
export const services = pgTable("services", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  duration: integer("duration").notNull(), // in minutes
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 100 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Performance index for salon services lookup
  index("services_salon_active_idx").on(table.salonId, table.isActive),
  // Index for category-based filtering
  index("services_category_idx").on(table.category),
]);

// Staff members table
export const staffMembers = pgTable("staff_members", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  specialties: text("specialties").array(),
  workingHours: jsonb("working_hours"), // JSON object with day-based schedule
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Performance index for salon staff lookup
  index("staff_salon_active_idx").on(table.salonId, table.isActive),
  // Index for user-based staff lookup
  index("staff_user_idx").on(table.userId),
]);

// Customers table
export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email").notNull(),
  phone: varchar("phone"),
  preferences: jsonb("preferences"),
  loyaltyPoints: integer("loyalty_points").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bookings table - Enhanced to support multiple treatments
export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  // For backwards compatibility with single-treatment bookings
  staffMemberId: uuid("staff_member_id").references(() => staffMembers.id),
  serviceId: uuid("service_id").references(() => services.id),
  appointmentDate: timestamp("appointment_date").notNull(),
  // Total duration for all treatments in this booking session
  totalDuration: integer("total_duration").notNull().default(0),
  // Legacy duration field for backwards compatibility
  duration: integer("duration"),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }),
  status: bookingStatusEnum("status").notNull().default("pending"),
  notes: text("notes"),
  paymentIntentId: varchar("payment_intent_id"),
  // Indicates if this is a multi-treatment booking or legacy single treatment
  isMultiTreatment: boolean("is_multi_treatment").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Performance index for salon bookings lookup
  index("bookings_salon_date_idx").on(table.salonId, table.appointmentDate),
  // Index for staff member bookings
  index("bookings_staff_date_idx").on(table.staffMemberId, table.appointmentDate),
  // Index for booking status queries
  index("bookings_status_idx").on(table.status),
  // Index for multi-treatment bookings
  index("bookings_multi_treatment_idx").on(table.isMultiTreatment),
]);

// Booking Items table - Individual treatments within a booking session
export const bookingItems = pgTable("booking_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").notNull().references(() => services.id),
  staffMemberId: uuid("staff_member_id").references(() => staffMembers.id),
  // Absolute start time for this treatment (not relative to booking)
  startTime: timestamp("start_time").notNull(),
  duration: integer("duration").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }),
  notes: text("notes"),
  // Order of treatments in the booking session
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Performance index for booking items lookup
  index("booking_items_booking_idx").on(table.bookingId),
  // Index for staff scheduling
  index("booking_items_staff_time_idx").on(table.staffMemberId, table.startTime),
  // Index for sorting items within a booking
  index("booking_items_sort_idx").on(table.bookingId, table.sortOrder),
]);

// Salon Sites table
export const salonSites = pgTable("salon_sites", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }).unique(),
  templateKey: varchar("template_key", { length: 50 }).notNull().default("default"),
  theme: jsonb("theme"),
  seo: jsonb("seo"),
  navigation: jsonb("navigation"),
  footer: jsonb("footer"),
  published: boolean("published").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Performance index for published salon sites
  index("salon_sites_published_idx").on(table.published),
]);

// Salon Pages table
export const salonPages = pgTable("salon_pages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  slug: varchar("slug", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  type: pageTypeEnum("type").notNull().default("custom"),
  sections: jsonb("sections"),
  seo: jsonb("seo"),
  isPublished: boolean("is_published").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Unique constraint to prevent duplicate slugs per salon
  uniqueIndex("salon_pages_salon_slug_unique").on(table.salonId, table.slug),
  // Performance index for public queries
  index("salon_pages_salon_published_idx").on(table.salonId, table.isPublished),
]);

// Subscription Plans table - defines the pricing tiers and features
export const subscriptionPlans = pgTable("subscription_plans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  tier: planTierEnum("tier").notNull().unique(),
  description: text("description").notNull(),
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).notNull(),
  annualPrice: decimal("annual_price", { precision: 10, scale: 2 }).notNull(),
  stripePriceIdMonthly: varchar("stripe_price_id_monthly"),
  stripePriceIdAnnual: varchar("stripe_price_id_annual"),
  maxStaffMembers: integer("max_staff_members"), // null means unlimited
  features: jsonb("features").notNull(), // array of features as JSON
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Performance index for active plans lookup
  index("subscription_plans_active_idx").on(table.isActive, table.sortOrder),
  // Index for tier-based queries
  index("subscription_plans_tier_idx").on(table.tier),
]);

// Salon Customer Authentication table - separate customer accounts for each salon website
export const salonCustomerAuth = pgTable("salon_customer_auth", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  salonId: uuid("salon_id").notNull().references(() => salons.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 255 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  isVerified: boolean("is_verified").default(false),
  verificationToken: varchar("verification_token", { length: 255 }),
  resetPasswordToken: varchar("reset_password_token", { length: 255 }),
  resetPasswordExpires: timestamp("reset_password_expires"),
  lastLoginAt: timestamp("last_login_at"),
  preferences: jsonb("preferences"), // Customer preferences like notifications, booking reminders
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Unique constraint to ensure one account per email per salon
  uniqueIndex("salon_customer_auth_salon_email_unique").on(table.salonId, table.email),
  // Performance index for login queries
  index("salon_customer_auth_email_idx").on(table.email),
  // Index for salon customer lookups
  index("salon_customer_auth_salon_idx").on(table.salonId),
]);

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  salon: one(salons, {
    fields: [users.salonId],
    references: [salons.id],
  }),
  ownedSalons: many(salons),
  staffMember: one(staffMembers, {
    fields: [users.id],
    references: [staffMembers.userId],
  }),
  customer: one(customers, {
    fields: [users.id],
    references: [customers.userId],
  }),
}));

export const salonsRelations = relations(salons, ({ one, many }) => ({
  owner: one(users, {
    fields: [salons.ownerId],
    references: [users.id],
  }),
  services: many(services),
  staffMembers: many(staffMembers),
  customers: many(customers),
  salonCustomerAuth: many(salonCustomerAuth),
  bookings: many(bookings),
  salonSite: one(salonSites, {
    fields: [salons.id],
    references: [salonSites.salonId],
  }),
  salonPages: many(salonPages),
}));

export const salonCustomerAuthRelations = relations(salonCustomerAuth, ({ one, many }) => ({
  salon: one(salons, {
    fields: [salonCustomerAuth.salonId],
    references: [salons.id],
  }),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  salon: one(salons, {
    fields: [services.salonId],
    references: [salons.id],
  }),
  bookings: many(bookings),
}));

export const staffMembersRelations = relations(staffMembers, ({ one, many }) => ({
  user: one(users, {
    fields: [staffMembers.userId],
    references: [users.id],
  }),
  salon: one(salons, {
    fields: [staffMembers.salonId],
    references: [salons.id],
  }),
  bookings: many(bookings),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(users, {
    fields: [customers.userId],
    references: [users.id],
  }),
  salon: one(salons, {
    fields: [customers.salonId],
    references: [salons.id],
  }),
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  salon: one(salons, {
    fields: [bookings.salonId],
    references: [salons.id],
  }),
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id],
  }),
  staffMember: one(staffMembers, {
    fields: [bookings.staffMemberId],
    references: [staffMembers.id],
  }),
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  bookingItems: many(bookingItems),
}));

export const bookingItemsRelations = relations(bookingItems, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingItems.bookingId],
    references: [bookings.id],
  }),
  service: one(services, {
    fields: [bookingItems.serviceId],
    references: [services.id],
  }),
  staffMember: one(staffMembers, {
    fields: [bookingItems.staffMemberId],
    references: [staffMembers.id],
  }),
}));

export const salonSitesRelations = relations(salonSites, ({ one }) => ({
  salon: one(salons, {
    fields: [salonSites.salonId],
    references: [salons.id],
  }),
}));

export const salonPagesRelations = relations(salonPages, ({ one }) => ({
  salon: one(salons, {
    fields: [salonPages.salonId],
    references: [salons.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSalonSchema = createInsertSchema(salons).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  salonId: true,  // salonId comes from URL parameter, not request body
  createdAt: true,
  updatedAt: true,
}).extend({
  appointmentDate: z.coerce.date()
});

export const insertBookingItemSchema = createInsertSchema(bookingItems).omit({
  id: true,
  bookingId: true,  // bookingId comes from parent booking
  createdAt: true,
}).extend({
  startTime: z.coerce.date()
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  salonId: true,  // salonId comes from URL parameter, not request body
  createdAt: true,
  updatedAt: true,
});

export const insertStaffMemberSchema = createInsertSchema(staffMembers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSalonSiteSchema = createInsertSchema(salonSites).omit({
  id: true,
  salonId: true,  // salonId comes from URL parameter, not request body
  updatedAt: true,
});

// Page section schemas for proper validation
export const pageSectionSchema = z.object({
  id: z.string(),
  type: z.enum(["hero", "services", "about", "gallery", "contact", "staff", "testimonials", "custom"]),
  order: z.number(),
  content: z.record(z.any()), // Flexible content object
  styles: z.record(z.any()).optional(), // Optional styling
});

export const insertSalonPageSchema = createInsertSchema(salonPages).omit({
  id: true,
  salonId: true,  // salonId comes from URL parameter, not request body
  createdAt: true,
  updatedAt: true,
}).extend({
  sections: z.union([
    z.array(pageSectionSchema),
    z.record(z.any()) // Allow flat object format for simple content management
  ]).optional(),
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Salon Customer Auth types
export type SalonCustomerAuth = typeof salonCustomerAuth.$inferSelect;
export type InsertSalonCustomerAuth = typeof salonCustomerAuth.$inferInsert;

export const insertSalonCustomerAuthSchema = createInsertSchema(salonCustomerAuth).omit({
  id: true,
  salonId: true,  // salonId comes from URL parameter, not request body
  passwordHash: true,  // passwordHash is generated from password input
  verificationToken: true,
  resetPasswordToken: true,
  resetPasswordExpires: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export type InsertSalonCustomerAuthForm = z.infer<typeof insertSalonCustomerAuthSchema>;

// Page section types
export type PageSection = z.infer<typeof pageSectionSchema>;

// SEO and Theme interfaces for SalonSite
export const seoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  keywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().url().optional(),
  ogUrl: z.string().url().optional(),
  canonical: z.string().url().optional(),
  twitterImage: z.string().url().optional(),
});

export const themeSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Primary color must be a valid hex color"),
  secondaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Secondary color must be a valid hex color"),
  accentColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Accent color must be a valid hex color"),
  fontFamily: z.string().optional(),
  fontSize: z.string().optional(),
});

export const navigationSchema = z.object({
  items: z.array(z.object({
    label: z.string(),
    href: z.string(),
    external: z.boolean().default(false),
  })).optional(),
});

export const footerSchema = z.object({
  text: z.string().optional(),
  socialLinks: z.object({
    facebook: z.string().url().optional(),
    instagram: z.string().url().optional(),
    twitter: z.string().url().optional(),
    linkedin: z.string().url().optional(),
  }).optional(),
});

// Enhanced SalonSite schema with proper validation
export const updateSalonSiteSchema = z.object({
  templateKey: z.string().optional(),
  published: z.boolean().optional(),
  theme: themeSchema.optional(),
  seo: seoSchema.optional(),
  navigation: navigationSchema.optional(),
  footer: footerSchema.optional(),
});

// Public booking schema for customer booking requests
export const publicBookingSchema = z.object({
  serviceId: z.string().uuid("Service ID must be a valid UUID"),
  staffMemberId: z.string().uuid("Staff member ID must be a valid UUID").optional(),
  appointmentDate: z.string().refine((val) => {
    const date = new Date(val);
    return !isNaN(date.getTime()) && date >= new Date(new Date().setHours(0, 0, 0, 0));
  }, "Appointment date must be a valid ISO date string and not in the past"),
  appointmentTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Appointment time must be in HH:MM format"),
  customerInfo: z.object({
    firstName: z.string().min(1, "First name is required").max(100, "First name too long"),
    lastName: z.string().min(1, "Last name is required").max(100, "Last name too long"),
    email: z.string().email("Valid email address is required").max(255, "Email too long"),
    phone: z.string().min(1, "Phone number is required").max(20, "Phone number too long"),
    notes: z.string().max(500, "Notes must be less than 500 characters").optional(),
  }),
});

// Multi-treatment booking schema for cart-based bookings
export const multiTreatmentBookingSchema = z.object({
  cartData: z.array(z.object({
    serviceId: z.string().uuid("Service ID must be a valid UUID"),
    startTime: z.string().refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    }, "Start time must be a valid ISO date string and not in the past"),
    staffMemberId: z.string().uuid("Staff member ID must be a valid UUID").optional(),
    notes: z.string().max(500, "Notes too long").optional(),
  })).min(1, "Cart must contain at least one treatment"),
  customerData: z.object({
    customerName: z.string().min(1, "Customer name is required").max(200, "Customer name too long"),
    customerEmail: z.string().email("Invalid email address"),
    customerPhone: z.string().max(20, "Phone number too long").optional(),
    notes: z.string().max(500, "Notes too long").optional(),
  }),
});

// Salon Scheduling Settings Schema
export const timeSlotSchema = z.object({
  open: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
  close: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
}).refine(data => data.open < data.close, "Opening time must be before closing time");

export const breakSlotSchema = z.object({
  start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
  end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
}).refine(data => data.start < data.end, "Break start time must be before end time");

export const holidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  closed: z.boolean(),
  hours: z.array(timeSlotSchema).optional(),
});

export const salonSchedulingSettingsSchema = z.object({
  timezone: z.string().min(1, "Timezone is required"), // IANA timezone
  businessHours: z.record(
    z.string().regex(/^[0-6]$/, "Day must be 0-6 (Sunday-Saturday)"),
    z.array(timeSlotSchema)
  ),
  breaks: z.record(
    z.string().regex(/^[0-6]$/, "Day must be 0-6 (Sunday-Saturday)"),
    z.array(breakSlotSchema)
  ).optional(),
  leadTimeMinutes: z.number().int().min(0, "Lead time must be non-negative"),
  bookingWindow: z.object({
    minMinutesFromNow: z.number().int().min(0).optional(),
    maxDaysFromNow: z.number().int().min(1, "Booking window must be at least 1 day"),
  }),
  buffers: z.object({
    beforeMinutes: z.number().int().min(0).max(60, "Buffer cannot exceed 60 minutes"),
    afterMinutes: z.number().int().min(0).max(60, "Buffer cannot exceed 60 minutes"),
  }),
  earliestLatest: z.object({
    earliest: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
    latest: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format"),
  }).refine(data => data.earliest < data.latest, "Earliest time must be before latest time").optional(),
  holidays: z.array(holidaySchema).optional(),
});

// Default salon scheduling settings
export const defaultSalonSchedulingSettings: any = {
  timezone: "Europe/London", // Default to UK timezone
  businessHours: {
    monday: { isOpen: true, openTime: "09:00", closeTime: "17:00" },
    tuesday: { isOpen: true, openTime: "09:00", closeTime: "17:00" },
    wednesday: { isOpen: true, openTime: "09:00", closeTime: "17:00" },
    thursday: { isOpen: true, openTime: "09:00", closeTime: "17:00" },
    friday: { isOpen: true, openTime: "09:00", closeTime: "17:00" },
    saturday: { isOpen: false, openTime: "09:00", closeTime: "17:00" },
    sunday: { isOpen: false, openTime: "09:00", closeTime: "17:00" },
  },
  leadTime: 120, // 2 hours lead time in minutes
  bookingWindow: 30, // Can book up to 30 days ahead
  bufferBeforeMinutes: 5,
  bufferAfterMinutes: 5,
};

// Select types
export type User = typeof users.$inferSelect;
export type Salon = typeof salons.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type BookingItem = typeof bookingItems.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type StaffMember = typeof staffMembers.$inferSelect;
export type SalonSite = typeof salonSites.$inferSelect;
export type SalonPage = typeof salonPages.$inferSelect;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;

// Insert types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type InsertUser = typeof users.$inferInsert;
export type InsertSalon = z.infer<typeof insertSalonSchema>;
export type InsertService = z.infer<typeof insertServiceSchema>;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertBookingItem = z.infer<typeof insertBookingItemSchema>;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertStaffMember = z.infer<typeof insertStaffMemberSchema>;
export type InsertSalonSite = z.infer<typeof insertSalonSiteSchema>;
export type InsertSalonPage = z.infer<typeof insertSalonPageSchema>;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type PublicBooking = z.infer<typeof publicBookingSchema>;
export type MultiTreatmentBooking = z.infer<typeof multiTreatmentBookingSchema>;

// SEO and Theme types
export type SeoData = z.infer<typeof seoSchema>;
export type ThemeData = z.infer<typeof themeSchema>;
export type NavigationData = z.infer<typeof navigationSchema>;
export type FooterData = z.infer<typeof footerSchema>;
export type UpdateSalonSite = z.infer<typeof updateSalonSiteSchema>;

// Staff availability schemas
export const timeOffSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  reason: z.string().max(255, "Reason must be 255 characters or less").optional(),
  allDay: z.boolean().default(true),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format").optional(),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Time must be in HH:MM format").optional(),
}).refine(data => {
  if (!data.allDay && (!data.startTime || !data.endTime)) {
    return false;
  }
  if (!data.allDay && data.startTime && data.endTime) {
    return data.startTime < data.endTime;
  }
  return true;
}, "For partial day time-off, both start and end times are required and start must be before end");

export const staffAvailabilitySchema = z.object({
  // Override salon business hours for this staff member
  workingHours: z.record(
    z.string().regex(/^[0-6]$/, "Day must be 0-6 (Sunday-Saturday)"),
    z.array(timeSlotSchema)
  ).optional(),
  // Regular breaks for this staff member
  breaks: z.record(
    z.string().regex(/^[0-6]$/, "Day must be 0-6 (Sunday-Saturday)"),
    z.array(breakSlotSchema)
  ).optional(),
  // Time off requests/approved absences
  timeOff: z.array(timeOffSchema).optional(),
  // Whether this staff member uses salon default hours (true) or custom hours (false)
  usesSalonHours: z.boolean().default(true),
});

// Salon Scheduling types
export type SalonSchedulingSettings = z.infer<typeof salonSchedulingSettingsSchema>;
export type TimeSlot = z.infer<typeof timeSlotSchema>;
export type BreakSlot = z.infer<typeof breakSlotSchema>;
export type Holiday = z.infer<typeof holidaySchema>;

// Staff Availability types
export type StaffAvailability = z.infer<typeof staffAvailabilitySchema>;
export type TimeOff = z.infer<typeof timeOffSchema>;

// Global Settings Schema
export const globalSettings = pgTable("global_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platformName: varchar("platform_name").notNull().default("BeautyHub Platform"),
  platformDescription: text("platform_description").default("Multi-salon beauty platform for seamless bookings and management"),
  defaultTimezone: varchar("default_timezone").notNull().default("Europe/London"),
  defaultCurrency: varchar("default_currency").notNull().default("GBP"),
  defaultTemplate: varchar("default_template").notNull().default("default"),
  defaultColors: json("default_colors").default({
    primary: "#f97316",
    secondary: "#f3f4f6",
    accent: "#3b82f6",
  }),
  enableTwoFactor: boolean("enable_two_factor").default(false),
  sessionTimeout: integer("session_timeout").default(120),
  passwordMinLength: integer("password_min_length").default(8),
  requirePasswordComplexity: boolean("require_password_complexity").default(true),
  enableCaching: boolean("enable_caching").default(true),
  enableCompression: boolean("enable_compression").default(true),
  enableCDN: boolean("enable_cdn").default(false),
  maxUploadSize: integer("max_upload_size").default(10),
  fromName: varchar("from_name").default("BeautyHub Platform"),
  fromEmail: varchar("from_email").default("noreply@beautyhub.com"),
  enableEmailNotifications: boolean("enable_email_notifications").default(true),
  enableAnalytics: boolean("enable_analytics").default(true),
  enableHeatmaps: boolean("enable_heatmaps").default(false),
  enableErrorTracking: boolean("enable_error_tracking").default(true),
  dataRetentionDays: integer("data_retention_days").default(365),
  stripeSecretKey: varchar("stripe_secret_key"),
  stripePublicKey: varchar("stripe_public_key"),
  sendGridApiKey: varchar("sendgrid_api_key"),
  updatedAt: timestamp("updated_at").default(sql`now()`),
  updatedBy: varchar("updated_by"),
});

export type GlobalSettings = typeof globalSettings.$inferSelect;
export type InsertGlobalSettings = typeof globalSettings.$inferInsert;

export const insertGlobalSettingsSchema = createInsertSchema(globalSettings).omit({
  id: true,
  updatedAt: true,
  updatedBy: true,
});

export type InsertGlobalSettingsForm = z.infer<typeof insertGlobalSettingsSchema>;
