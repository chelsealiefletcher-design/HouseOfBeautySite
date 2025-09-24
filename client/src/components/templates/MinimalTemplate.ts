import { HeroSection } from "@/components/sections/HeroSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { FooterSection } from "@/components/sections/FooterSection";
import { BookingWidget } from "@/components/sections/BookingWidget";
import type { TemplateConfig } from "./TemplateRegistry";

export const MinimalTemplate: TemplateConfig = {
  key: "minimal",
  name: "Minimal Template",
  description: "Simple, elegant design with essential elements only",
  preview: "/template-previews/minimal.jpg",
  sections: {
    "hero": HeroSection,
    "services": ServicesSection,
    "contact": ContactSection,
    "footer": FooterSection,
    "booking": BookingWidget,
  },
  layout: {
    maxWidth: "1000px",
    spacing: "1.5rem",
    containerPadding: "px-4 sm:px-6",
  },
  features: [
    "Clean hero section",
    "Essential services display",
    "Simple contact information",
    "Minimal footer",
    "Fast loading",
    "Mobile optimized",
    "Easy navigation",
    "Focused content",
  ],
};