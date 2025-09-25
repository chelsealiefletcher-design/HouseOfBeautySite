import { db } from "./db";
import { 
  users, 
  salons, 
  services, 
  staffMembers, 
  customers, 
  bookings,
  subscriptionPlans,
  type InsertUser,
  type InsertSalon,
  type InsertService,
  type InsertStaffMember,
  type InsertCustomer,
  type InsertBooking,
  type InsertSubscriptionPlan
} from "@shared/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { DEV_USERS } from "./devAuth";

// Helper function to generate random date within range
function randomDateBetween(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// Helper function to generate random price in range
function randomPrice(min: number, max: number): string {
  return (Math.random() * (max - min) + min).toFixed(2);
}

export async function seedDatabase() {
  console.log("🌱 Starting database seeding...");

  try {
    // Clear existing data (in reverse order of dependencies)
    console.log("Clearing existing data...");
    await db.delete(bookings);
    await db.delete(customers);
    await db.delete(staffMembers);
    await db.delete(services);
    await db.delete(salons);
    await db.delete(users);
    await db.delete(subscriptionPlans);

    // 1. Create Super Admin User
    console.log("Creating super admin user...");
    const superAdminUser: InsertUser = {
      id: "super-admin-001",
      email: "admin@beautyplatform.com",
      firstName: "Platform",
      lastName: "Administrator",
      role: "super_admin",
      profileImageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
    };
    await db.insert(users).values(superAdminUser);

    // 2. Create Salon Data
    console.log("Creating salons and salon admins...");
    
    const salonData = [
      {
        salon: {
          name: "Luxe Beauty Studio",
          slug: "luxe-beauty-studio",
          email: "info@luxebeautystudio.co.uk",
          phone: "+44 20 7123 4567",
          address: "123 King's Road, Chelsea, London SW3 4RP",
          description: "Premier luxury beauty salon in the heart of Chelsea offering comprehensive beauty treatments in an elegant setting.",
          primaryColor: "#d4af37",
          secondaryColor: "#f8f9fa",
          paymentModel: "commission" as const,
          commissionRate: "8.00",
          status: "active" as const,
        },
        admin: {
          email: "sarah@luxebeautystudio.co.uk",
          firstName: "Sarah",
          lastName: "Mitchell",
          profileImageUrl: "https://images.unsplash.com/photo-1494790108755-2616b612b08c?w=400&h=400&fit=crop&crop=face",
        }
      },
      {
        salon: {
          name: "Urban Glow Wellness",
          slug: "urban-glow-wellness",
          email: "hello@urbanglow.co.uk",
          phone: "+44 161 789 0123",
          address: "45 Deansgate, Manchester M3 2AY",
          description: "Modern wellness spa specializing in holistic beauty treatments and relaxation therapies.",
          primaryColor: "#22c55e",
          secondaryColor: "#f0fdf4",
          paymentModel: "subscription" as const,
          subscriptionFee: "299.00",
          commissionRate: "5.00",
          status: "active" as const,
        },
        admin: {
          email: "james@urbanglow.co.uk",
          firstName: "James",
          lastName: "Wilson",
          profileImageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
        }
      },
      {
        salon: {
          name: "Serenity Spa & Salon",
          slug: "serenity-spa-salon",
          email: "bookings@serenityspa.co.uk",
          phone: "+44 131 456 7890",
          address: "78 George Street, Edinburgh EH2 3BU",
          description: "Tranquil spa experience combining traditional and contemporary beauty treatments in Edinburgh's New Town.",
          primaryColor: "#8b5cf6",
          secondaryColor: "#faf5ff",
          paymentModel: "hybrid" as const,
          subscriptionFee: "199.00",
          commissionRate: "6.50",
          status: "active" as const,
        },
        admin: {
          email: "emma@serenityspa.co.uk",
          firstName: "Emma",
          lastName: "Thompson",
          profileImageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face",
        }
      },
      {
        salon: {
          name: "The Hair Lounge",
          slug: "the-hair-lounge",
          email: "info@thehairlounge.co.uk",
          phone: "+44 117 234 5678",
          address: "92 Park Street, Bristol BS1 5LA",
          description: "Contemporary hair salon focusing on cutting-edge styles and color expertise for the modern client.",
          primaryColor: "#f97316",
          secondaryColor: "#fff7ed",
          paymentModel: "commission" as const,
          commissionRate: "7.00",
          status: "active" as const,
        },
        admin: {
          email: "alex@thehairlounge.co.uk",
          firstName: "Alex",
          lastName: "Carter",
          profileImageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face",
        }
      },
      {
        salon: {
          name: "Bliss Beauty Bar",
          slug: "bliss-beauty-bar",
          email: "contact@blissbeautybar.co.uk",
          phone: "+44 121 345 6789",
          address: "156 Corporation Street, Birmingham B4 6TB",
          description: "Vibrant beauty bar offering express treatments and full-service beauty solutions for busy professionals.",
          primaryColor: "#ec4899",
          secondaryColor: "#fdf2f8",
          paymentModel: "commission" as const,
          commissionRate: "5.50",
          status: "pending" as const,
        },
        admin: {
          email: "maya@blissbeautybar.co.uk",
          firstName: "Maya",
          lastName: "Patel",
          profileImageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop&crop=face",
        }
      }
    ];

    // Create salon admins and salons
    const createdSalons = [];
    const devSalonAdmins = DEV_USERS.filter(u => u.role === "salon_admin");
    
    for (let i = 0; i < salonData.length; i++) {
      const { salon, admin } = salonData[i];
      // Use predefined dev user ID if available, otherwise generate one
      const devAdmin = devSalonAdmins[i];
      const adminUser: InsertUser = {
        id: devAdmin ? devAdmin.id : nanoid(),
        email: devAdmin ? devAdmin.email : admin.email,
        firstName: devAdmin ? devAdmin.firstName : admin.firstName,
        lastName: devAdmin ? devAdmin.lastName : admin.lastName,
        role: "salon_admin",
        profileImageUrl: admin.profileImageUrl,
      };
      
      const [createdAdmin] = await db.insert(users).values(adminUser).returning();
      
      const salonWithOwner: InsertSalon = {
        ...salon,
        ownerId: createdAdmin.id,
      };
      
      const [createdSalon] = await db.insert(salons).values(salonWithOwner).returning();
      createdSalons.push(createdSalon);
      
      // Update user with salon reference
      await db.update(users)
        .set({ salonId: createdSalon.id })
        .where(eq(users.id, createdAdmin.id));
    }

    // 3. Create Services for each salon
    console.log("Creating services...");
    
    const serviceTemplates = {
      hair: [
        { name: "Cut & Blow Dry", duration: 60, priceRange: [35, 65], category: "Hair" },
        { name: "Wash, Cut & Blow Dry", duration: 90, priceRange: [45, 80], category: "Hair" },
        { name: "Full Head Highlights", duration: 180, priceRange: [80, 150], category: "Hair" },
        { name: "Root Touch Up", duration: 120, priceRange: [60, 95], category: "Hair" },
        { name: "Full Head Colour", duration: 150, priceRange: [70, 120], category: "Hair" },
        { name: "Balayage", duration: 240, priceRange: [100, 180], category: "Hair" },
        { name: "Deep Conditioning Treatment", duration: 45, priceRange: [25, 45], category: "Hair" },
      ],
      beauty: [
        { name: "Classic Facial", duration: 60, priceRange: [40, 70], category: "Facial" },
        { name: "Anti-Aging Facial", duration: 90, priceRange: [60, 100], category: "Facial" },
        { name: "Hydrating Facial", duration: 75, priceRange: [50, 85], category: "Facial" },
        { name: "Express Facial", duration: 30, priceRange: [25, 40], category: "Facial" },
        { name: "Eyebrow Shape & Tint", duration: 30, priceRange: [20, 35], category: "Brows" },
        { name: "Eyelash Extensions", duration: 120, priceRange: [40, 80], category: "Lashes" },
        { name: "Lash Lift & Tint", duration: 45, priceRange: [30, 50], category: "Lashes" },
      ],
      nails: [
        { name: "Classic Manicure", duration: 45, priceRange: [25, 40], category: "Nails" },
        { name: "Gel Manicure", duration: 60, priceRange: [30, 50], category: "Nails" },
        { name: "Classic Pedicure", duration: 60, priceRange: [30, 50], category: "Nails" },
        { name: "Gel Pedicure", duration: 75, priceRange: [40, 65], category: "Nails" },
        { name: "Nail Art (per nail)", duration: 10, priceRange: [5, 15], category: "Nails" },
      ],
      massage: [
        { name: "Swedish Massage", duration: 60, priceRange: [50, 85], category: "Massage" },
        { name: "Deep Tissue Massage", duration: 90, priceRange: [70, 110], category: "Massage" },
        { name: "Hot Stone Massage", duration: 90, priceRange: [80, 120], category: "Massage" },
        { name: "Aromatherapy Massage", duration: 75, priceRange: [60, 95], category: "Massage" },
        { name: "Express Back Massage", duration: 30, priceRange: [30, 50], category: "Massage" },
      ]
    };

    for (const salon of createdSalons) {
      let servicesToAdd = [];
      
      // Each salon gets different service combinations
      if (salon.name.includes("Hair Lounge")) {
        servicesToAdd = [...serviceTemplates.hair, ...serviceTemplates.beauty.slice(0, 3)];
      } else if (salon.name.includes("Luxe Beauty")) {
        servicesToAdd = [...serviceTemplates.beauty, ...serviceTemplates.nails, ...serviceTemplates.massage.slice(0, 2)];
      } else if (salon.name.includes("Urban Glow") || salon.name.includes("Serenity")) {
        servicesToAdd = [...serviceTemplates.massage, ...serviceTemplates.beauty, ...serviceTemplates.nails.slice(0, 3)];
      } else {
        servicesToAdd = [...serviceTemplates.beauty, ...serviceTemplates.nails];
      }

      for (const serviceTemplate of servicesToAdd) {
        const service: InsertService = {
          salonId: salon.id,
          name: serviceTemplate.name,
          description: `Professional ${serviceTemplate.name.toLowerCase()} service`,
          duration: serviceTemplate.duration,
          price: randomPrice(serviceTemplate.priceRange[0], serviceTemplate.priceRange[1]),
          category: serviceTemplate.category,
          isActive: true,
        };
        
        await db.insert(services).values(service);
      }
    }

    // 4. Create Staff Members
    console.log("Creating staff members...");
    
    const staffData = [
      // Luxe Beauty Studio Staff
      {
        salonId: createdSalons[0].id,
        user: {
          email: "jenny.beautician@luxebeautystudio.co.uk",
          firstName: "Jenny",
          lastName: "Roberts",
          role: "staff_member" as const,
          profileImageUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face",
        },
        specialties: ["Facial Treatments", "Anti-Aging", "Skin Analysis"],
        workingHours: {
          monday: { start: "09:00", end: "17:00", available: true },
          tuesday: { start: "09:00", end: "17:00", available: true },
          wednesday: { start: "09:00", end: "17:00", available: true },
          thursday: { start: "09:00", end: "17:00", available: true },
          friday: { start: "09:00", end: "17:00", available: true },
          saturday: { start: "10:00", end: "16:00", available: true },
          sunday: { available: false }
        }
      },
      {
        salonId: createdSalons[0].id,
        user: {
          email: "marcus.nails@luxebeautystudio.co.uk",
          firstName: "Marcus",
          lastName: "Chen",
          role: "staff_member" as const,
          profileImageUrl: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=400&h=400&fit=crop&crop=face",
        },
        specialties: ["Nail Art", "Gel Extensions", "Pedicures"],
        workingHours: {
          monday: { available: false },
          tuesday: { start: "10:00", end: "18:00", available: true },
          wednesday: { start: "10:00", end: "18:00", available: true },
          thursday: { start: "10:00", end: "18:00", available: true },
          friday: { start: "10:00", end: "18:00", available: true },
          saturday: { start: "09:00", end: "17:00", available: true },
          sunday: { start: "11:00", end: "15:00", available: true }
        }
      },
      // Urban Glow Wellness Staff
      {
        salonId: createdSalons[1].id,
        user: {
          email: "lisa.massage@urbanglow.co.uk",
          firstName: "Lisa",
          lastName: "Johnson",
          role: "staff_member" as const,
          profileImageUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=400&fit=crop&crop=face",
        },
        specialties: ["Swedish Massage", "Deep Tissue", "Aromatherapy"],
        workingHours: {
          monday: { start: "08:00", end: "16:00", available: true },
          tuesday: { start: "08:00", end: "16:00", available: true },
          wednesday: { start: "08:00", end: "16:00", available: true },
          thursday: { start: "08:00", end: "16:00", available: true },
          friday: { start: "08:00", end: "16:00", available: true },
          saturday: { available: false },
          sunday: { available: false }
        }
      },
      // Hair Lounge Staff
      {
        salonId: createdSalons[3].id,
        user: {
          email: "david.stylist@thehairlounge.co.uk",
          firstName: "David",
          lastName: "Brown",
          role: "staff_member" as const,
          profileImageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
        },
        specialties: ["Color Specialist", "Balayage", "Men's Cuts"],
        workingHours: {
          monday: { available: false },
          tuesday: { start: "09:00", end: "19:00", available: true },
          wednesday: { start: "09:00", end: "19:00", available: true },
          thursday: { start: "09:00", end: "19:00", available: true },
          friday: { start: "09:00", end: "19:00", available: true },
          saturday: { start: "08:00", end: "18:00", available: true },
          sunday: { start: "10:00", end: "16:00", available: true }
        }
      },
      {
        salonId: createdSalons[3].id,
        user: {
          email: "sophia.stylist@thehairlounge.co.uk",
          firstName: "Sophia",
          lastName: "Martinez",
          role: "staff_member" as const,
          profileImageUrl: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400&h=400&fit=crop&crop=face",
        },
        specialties: ["Women's Cuts", "Styling", "Treatments"],
        workingHours: {
          monday: { start: "10:00", end: "18:00", available: true },
          tuesday: { start: "10:00", end: "18:00", available: true },
          wednesday: { start: "10:00", end: "18:00", available: true },
          thursday: { start: "10:00", end: "18:00", available: true },
          friday: { start: "10:00", end: "18:00", available: true },
          saturday: { available: false },
          sunday: { available: false }
        }
      }
    ];

    // Get the predefined dev staff user ID
    const devStaffUser = DEV_USERS.find(u => u.role === "staff_member");
    
    for (let i = 0; i < staffData.length; i++) {
      const staff = staffData[i];
      const staffUser: InsertUser = {
        id: (i === 0 && devStaffUser) ? devStaffUser.id : nanoid(), // Use dev ID for first staff member
        email: (i === 0 && devStaffUser) ? devStaffUser.email : staff.user.email,
        firstName: (i === 0 && devStaffUser) ? devStaffUser.firstName : staff.user.firstName,
        lastName: (i === 0 && devStaffUser) ? devStaffUser.lastName : staff.user.lastName,
        role: staff.user.role,
        profileImageUrl: staff.user.profileImageUrl,
        salonId: staff.salonId,
      };
      
      const [createdStaffUser] = await db.insert(users).values(staffUser).returning();
      
      const staffMember: InsertStaffMember = {
        userId: createdStaffUser.id,
        salonId: staff.salonId,
        specialties: staff.specialties,
        workingHours: staff.workingHours,
        isActive: true,
      };
      
      await db.insert(staffMembers).values(staffMember);
    }

    // 5. Create Customer Users and Customers
    console.log("Creating customers...");
    
    const customerData = [
      {
        email: "olivia.customer@email.com",
        firstName: "Olivia",
        lastName: "Davis",
        phone: "+44 7700 900123",
        profileImageUrl: "https://images.unsplash.com/photo-1494790108755-2616b612b08c?w=400&h=400&fit=crop&crop=face",
      },
      {
        email: "william.customer@email.com",
        firstName: "William",
        lastName: "Taylor",
        phone: "+44 7700 900124",
        profileImageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
      },
      {
        email: "sophia.client@email.com",
        firstName: "Sophia",
        lastName: "Anderson",
        phone: "+44 7700 900125",
        profileImageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face",
      },
      {
        email: "james.client@email.com",
        firstName: "James",
        lastName: "Wilson",
        phone: "+44 7700 900126",
        profileImageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face",
      },
      {
        email: "emily.customer@email.com",
        firstName: "Emily",
        lastName: "Clark",
        phone: "+44 7700 900127",
        profileImageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop&crop=face",
      },
      {
        email: "michael.client@email.com",
        firstName: "Michael",
        lastName: "Moore",
        phone: "+44 7700 900128",
        profileImageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
      }
    ];

    const createdCustomers = [];
    let customerIndex = 0;
    
    for (const salon of createdSalons) {
      // Each salon gets 3-4 customers
      const numCustomers = 3 + Math.floor(Math.random() * 2);
      
      for (let i = 0; i < numCustomers; i++) {
        const customerInfo = customerData[customerIndex % customerData.length];
        
        // Create unique email for each customer
        const uniqueEmail = `${customerInfo.firstName.toLowerCase()}.${customerInfo.lastName.toLowerCase()}.${salon.slug}@email.com`;
        
        // Create customer user account
        const customerUser: InsertUser = {
          id: nanoid(),
          email: uniqueEmail,
          firstName: customerInfo.firstName,
          lastName: customerInfo.lastName,
          role: "customer",
          profileImageUrl: customerInfo.profileImageUrl,
          salonId: salon.id,
        };
        
        const [createdCustomerUser] = await db.insert(users).values(customerUser).returning();
        
        // Create customer record
        const customer: InsertCustomer = {
          userId: createdCustomerUser.id,
          firstName: customerInfo.firstName,
          lastName: customerInfo.lastName,
          email: uniqueEmail,
          phone: customerInfo.phone,
          preferences: {
            preferredStaff: null,
            allergies: [],
            notes: "Regular customer"
          },
          loyaltyPoints: Math.floor(Math.random() * 200),
        };
        
        const [createdCustomer] = await db.insert(customers).values(customer).returning();
        createdCustomers.push({ ...createdCustomer, salonId: salon.id });
        
        customerIndex++;
      }
    }

    // 6. Create Bookings with various statuses and dates
    console.log("Creating bookings...");
    
    // Get all services to create bookings
    const allServices = await db.select().from(services);
    const allStaffMembers = await db.select().from(staffMembers);

    const now = new Date();
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const oneMonthFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const bookingStatuses: Array<"confirmed" | "pending" | "cancelled" | "completed"> = [
      "confirmed", "pending", "cancelled", "completed"
    ];

    // Create 50-80 bookings across all salons
    const numBookings = 50 + Math.floor(Math.random() * 31);
    
    for (let i = 0; i < numBookings; i++) {
      const randomService = allServices[Math.floor(Math.random() * allServices.length)];
      const salonCustomers = createdCustomers.filter(c => c.salonId === randomService.salonId);
      const salonStaff = allStaffMembers.filter(s => s.salonId === randomService.salonId);
      
      if (salonCustomers.length === 0 || salonStaff.length === 0) continue;
      
      const randomCustomer = salonCustomers[Math.floor(Math.random() * salonCustomers.length)];
      const randomStaff = salonStaff[Math.floor(Math.random() * salonStaff.length)];
      
      // Determine appointment date and status based on time
      let appointmentDate: Date;
      let status: "confirmed" | "pending" | "cancelled" | "completed";
      
      const timePeriod = Math.random();
      if (timePeriod < 0.4) {
        // 40% past appointments (mostly completed)
        appointmentDate = randomDateBetween(oneMonthAgo, now);
        status = Math.random() < 0.8 ? "completed" : "cancelled";
      } else if (timePeriod < 0.7) {
        // 30% near future appointments (confirmed/pending)
        appointmentDate = randomDateBetween(now, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000));
        status = Math.random() < 0.8 ? "confirmed" : "pending";
      } else {
        // 30% future appointments (confirmed/pending)
        appointmentDate = randomDateBetween(new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), oneMonthFromNow);
        status = Math.random() < 0.9 ? "confirmed" : "pending";
      }
      
      // Calculate commission amount (5-8% of service price)
      const commissionRate = parseFloat(randomService.price) * 0.05; // 5% commission rate
      
      const booking: InsertBooking = {
        salonId: randomService.salonId,
        customerId: randomCustomer.id,
        staffMemberId: randomStaff.id,
        serviceId: randomService.id,
        appointmentDate,
        duration: randomService.duration,
        totalPrice: randomService.price,
        commissionAmount: commissionRate.toFixed(2),
        status,
        notes: status === "cancelled" ? "Customer cancellation" : 
               status === "completed" ? "Service completed successfully" : 
               "Looking forward to the appointment",
        paymentIntentId: status === "completed" ? `pi_${nanoid()}` : null,
      };
      
      await db.insert(bookings).values(booking);
    }

    // 7. Create Subscription Plans
    console.log("Creating subscription plans...");
    
    const subscriptionPlansData: InsertSubscriptionPlan[] = [
      {
        name: "Basic",
        tier: "basic",
        description: "Perfect for small salons getting started",
        monthlyPrice: "29.00",
        annualPrice: "290.00",
        stripePriceIdMonthly: "price_basic_monthly_gbp", // In production, use real Stripe price IDs
        stripePriceIdAnnual: "price_basic_annual_gbp",   // In production, use real Stripe price IDs
        maxStaffMembers: 3,
        features: [
          "Up to 3 staff members",
          "Basic booking system", 
          "Customer management",
          "Email notifications",
          "Standard support",
          "Mobile app access",
          "Basic analytics"
        ],
        isActive: true,
        sortOrder: 1
      },
      {
        name: "Professional",
        tier: "professional",
        description: "Everything you need to scale your business",
        monthlyPrice: "79.00",
        annualPrice: "790.00",
        stripePriceIdMonthly: "price_professional_monthly_gbp", // In production, use real Stripe price IDs
        stripePriceIdAnnual: "price_professional_annual_gbp",   // In production, use real Stripe price IDs
        maxStaffMembers: 10,
        features: [
          "Up to 10 staff members",
          "Advanced booking with calendar sync",
          "Customer profiles and history",
          "SMS & email notifications",
          "Analytics dashboard",
          "Priority support",
          "Custom branding",
          "Payment processing",
          "Online booking widget",
          "Staff scheduling",
          "Customer loyalty program"
        ],
        isActive: true,
        sortOrder: 2
      },
      {
        name: "Enterprise",
        tier: "enterprise",
        description: "Advanced features for salon chains and large businesses",
        monthlyPrice: "149.00",
        annualPrice: "1490.00",
        stripePriceIdMonthly: "price_enterprise_monthly_gbp", // In production, use real Stripe price IDs
        stripePriceIdAnnual: "price_enterprise_annual_gbp",   // In production, use real Stripe price IDs
        maxStaffMembers: null, // unlimited
        features: [
          "Unlimited staff members",
          "Multi-location management",
          "Advanced analytics and reporting",
          "API access",
          "White-label options",
          "Dedicated account manager",
          "Custom integrations",
          "Advanced staff permissions",
          "Bulk operations",
          "Custom workflows",
          "Priority phone support",
          "99.9% uptime SLA"
        ],
        isActive: true,
        sortOrder: 3
      }
    ];

    for (const planData of subscriptionPlansData) {
      await db.insert(subscriptionPlans).values(planData);
    }

    console.log("✅ Database seeding completed successfully!");
    console.log(`Created:`);
    console.log(`- 1 Super Admin user`);
    console.log(`- ${createdSalons.length} Salons with admin users`);
    console.log(`- ${allServices.length} Services across all salons`);
    console.log(`- ${allStaffMembers.length} Staff members`);
    console.log(`- ${createdCustomers.length} Customers`);
    console.log(`- ${numBookings} Bookings with various statuses`);
    console.log(`- 3 Subscription plans (Basic, Professional, Enterprise)`);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      console.log("Seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}