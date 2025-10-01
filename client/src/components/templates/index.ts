import { TemplateRegistry } from "./TemplateRegistry";
import { PremiumSalonTemplate } from "./PremiumSalonTemplate";
import { DefaultTemplate } from "./DefaultTemplate";
import { MinimalTemplate } from "./MinimalTemplate";
import { GalleryTemplate } from "./GalleryTemplate";

// Register all templates - PremiumSalon is now the primary template
TemplateRegistry.registerTemplate(PremiumSalonTemplate);
TemplateRegistry.registerTemplate(DefaultTemplate);
TemplateRegistry.registerTemplate(MinimalTemplate);
TemplateRegistry.registerTemplate(GalleryTemplate);

// Export everything
export * from "./TemplateRegistry";
export * from "./TemplateRenderer";
export { PremiumSalonTemplate, DefaultTemplate, MinimalTemplate, GalleryTemplate };

// Export helper functions
export const getRegisteredTemplates = () => TemplateRegistry.getTemplates();
export const getTemplateByKey = (key: string) => TemplateRegistry.getTemplate(key);
export const getSectionByType = (type: string) => TemplateRegistry.getSection(type);

// Template metadata for admin UI
export const templateMetadata = {
  default: {
    name: "Default",
    description: "Professional layout with all features",
    bestFor: ["Full-service salons", "Established businesses", "Feature-rich websites"],
    color: "#3b82f6",
  },
  minimal: {
    name: "Minimal", 
    description: "Clean and simple design",
    bestFor: ["New salons", "Simple services", "Quick setup"],
    color: "#6b7280",
  },
  gallery: {
    name: "Gallery",
    description: "Visual-focused design", 
    bestFor: ["Hair salons", "Beauty studios", "Visual portfolios"],
    color: "#f59e0b",
  },
};

// Default sections configuration for each page type
export const defaultPageSections = {
  home: {
    default: [
      { type: "hero", title: "Welcome Section" },
      { type: "services", title: "Featured Services" },
      { type: "testimonials", title: "Customer Reviews" },
      { type: "contact", title: "Get In Touch" },
      { type: "footer", title: "Footer" },
    ],
    minimal: [
      { type: "hero", title: "Welcome" },
      { type: "services", title: "Services" },
      { type: "contact", title: "Contact" },
      { type: "footer", title: "Footer" },
    ],
    gallery: [
      { type: "hero", title: "Visual Hero" },
      { type: "services", title: "Service Gallery" },
      { type: "staff", title: "Our Team" },
      { type: "footer", title: "Footer" },
    ],
  },
  services: {
    default: [
      { type: "hero", title: "Services Hero" },
      { type: "services", title: "All Services" },
      { type: "contact", title: "Book Now" },
      { type: "footer", title: "Footer" },
    ],
    minimal: [
      { type: "services", title: "Our Services" },
      { type: "contact", title: "Contact" },
      { type: "footer", title: "Footer" },
    ],
    gallery: [
      { type: "hero", title: "Services Gallery" },
      { type: "services", title: "Service Showcase" },
      { type: "footer", title: "Footer" },
    ],
  },
  about: {
    default: [
      { type: "hero", title: "About Us" },
      { type: "staff", title: "Meet Our Team" },
      { type: "testimonials", title: "What Clients Say" },
      { type: "contact", title: "Visit Us" },
      { type: "footer", title: "Footer" },
    ],
    minimal: [
      { type: "hero", title: "About" },
      { type: "staff", title: "Team" },
      { type: "contact", title: "Contact" },
      { type: "footer", title: "Footer" },
    ],
    gallery: [
      { type: "hero", title: "Our Story" },
      { type: "staff", title: "Team Gallery" },
      { type: "footer", title: "Footer" },
    ],
  },
  booking: {
    default: [
      { type: "hero", title: "Book Appointment" },
      { type: "services", title: "Available Services" },
      { type: "contact", title: "Contact Info" },
      { type: "footer", title: "Footer" },
    ],
    minimal: [
      { type: "services", title: "Services" },
      { type: "contact", title: "Contact" },
      { type: "footer", title: "Footer" },
    ],
    gallery: [
      { type: "hero", title: "Book Now" },
      { type: "services", title: "Service Options" },
      { type: "footer", title: "Footer" },
    ],
  },
};