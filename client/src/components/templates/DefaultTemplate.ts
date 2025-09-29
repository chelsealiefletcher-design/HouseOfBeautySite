import { HeroSection } from "@/components/sections/HeroSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { StaffSection } from "@/components/sections/StaffSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { FooterSection } from "@/components/sections/FooterSection";
import { BookingWidget } from "@/components/sections/BookingWidget";
import { EnhancedBookingWidget } from "@/components/booking/EnhancedBookingWidget";
import type { TemplateConfig } from "./TemplateRegistry";

export const DefaultTemplate: TemplateConfig = {
  key: "default",
  name: "Default Template",
  description: "Clean, professional layout with full feature set",
  preview: "/template-previews/default.jpg",
  sections: {
    "hero": HeroSection,
    "services": ServicesSection,
    "staff": StaffSection,
    "team": StaffSection, // Alias for staff
    "testimonials": TestimonialsSection,
    "reviews": TestimonialsSection, // Alias for testimonials
    "contact": ContactSection,
    "footer": FooterSection,
    "booking": BookingWidget, // Legacy single-treatment booking
    "enhanced-booking": EnhancedBookingWidget, // New multi-treatment booking
  },
  layout: {
    maxWidth: "1200px",
    spacing: "2rem",
    containerPadding: "px-4 sm:px-6 lg:px-8",
  },
  features: [
    "Full-width hero section",
    "Services grid with filtering",
    "Staff showcase with bios",
    "Customer testimonials carousel", 
    "Contact form with map",
    "Social media integration",
    "Newsletter signup",
    "Responsive design",
    "SEO optimized",
    "Booking integration",
  ],
};