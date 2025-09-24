import { HeroSection } from "@/components/sections/HeroSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { StaffSection } from "@/components/sections/StaffSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { FooterSection } from "@/components/sections/FooterSection";
import { BookingWidget } from "@/components/sections/BookingWidget";
import type { TemplateConfig, SectionComponent } from "./TemplateRegistry";

// Gallery-specific Hero component with enhanced image focus
const GalleryHeroSection: SectionComponent = (props) => {
  // Ensure gallery hero always uses image background by default
  const galleryData = {
    ...props.data,
    backgroundType: props.data?.backgroundType || "image",
    height: props.data?.height || "large",
    overlay: props.data?.overlay !== false,
    overlayOpacity: props.data?.overlayOpacity || 0.3,
  };
  
  return HeroSection({ ...props, data: galleryData });
};

// Gallery-specific Services component with masonry/grid layout
const GalleryServicesSection: SectionComponent = (props) => {
  const galleryData = {
    ...props.data,
    layout: props.data?.layout || "grid",
    columns: props.data?.columns || 4,
    showCategories: props.data?.showCategories !== false,
    categoryFilter: props.data?.categoryFilter !== false,
  };
  
  return ServicesSection({ ...props, data: galleryData });
};

// Gallery-specific Staff component with image focus
const GalleryStaffSection: SectionComponent = (props) => {
  const galleryData = {
    ...props.data,
    layout: props.data?.layout || "grid",
    columns: props.data?.columns || 4,
    showBio: props.data?.showBio !== false,
    showSpecialties: props.data?.showSpecialties !== false,
  };
  
  return StaffSection({ ...props, data: galleryData });
};

// Gallery-specific Testimonials component 
const GalleryTestimonialsSection: SectionComponent = (props) => {
  const galleryData = {
    ...props.data,
    layout: props.data?.layout || "grid",
    columns: props.data?.columns || 3,
    showRating: props.data?.showRating !== false,
  };
  
  return TestimonialsSection({ ...props, data: galleryData });
};

export const GalleryTemplate: TemplateConfig = {
  key: "gallery",
  name: "Gallery Template", 
  description: "Image-focused design for beauty/visual services",
  preview: "/template-previews/gallery.jpg",
  sections: {
    "hero": GalleryHeroSection,
    "services": GalleryServicesSection,
    "staff": GalleryStaffSection,
    "team": GalleryStaffSection, // Alias for staff
    "testimonials": GalleryTestimonialsSection,
    "reviews": GalleryTestimonialsSection, // Alias for testimonials
    "contact": ContactSection,
    "footer": FooterSection,
    "booking": BookingWidget,
  },
  layout: {
    maxWidth: "1400px",
    spacing: "3rem",
    containerPadding: "px-4 sm:px-6 lg:px-8",
  },
  features: [
    "Large visual hero",
    "Image-focused service display",
    "Photo gallery for staff",
    "Visual testimonials",
    "High-resolution images",
    "Masonry grid layouts",
    "Full-width sections",
    "Visual storytelling",
    "Portfolio showcase",
    "Instagram integration ready",
  ],
};