import { TemplateConfig } from "./TemplateRegistry";
import { HeroSection, ServicesSection, StaffSection, TestimonialsSection, LocationSection } from "./sections";

export const PremiumSalonTemplate: TemplateConfig = {
  key: "premium-salon",
  name: "Premium Salon",
  description: "AAA-quality professional salon landing page with booking integration",
  thumbnail: "/templates/premium-salon.jpg",
  
  sections: {
    hero: HeroSection,
    services: ServicesSection,
    staff: StaffSection,
    testimonials: TestimonialsSection,
    location: LocationSection,
  },
  
  layout: {
    maxWidth: "100%",
    spacing: "0",
    containerPadding: "px-0",
  },
  
  features: [
    "Professional hero section with full-bleed imagery",
    "Services showcase with pricing and booking",
    "Team member profiles with specialties",
    "Client testimonials and reviews",
    "Location and contact information",
    "Mobile-optimized design",
    "Rose gold luxury aesthetic",
  ],
};
