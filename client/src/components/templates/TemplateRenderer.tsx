import { useMemo } from "react";
import { ThemeProvider, type ThemeConfig } from "@/providers/ThemeProvider";
import { TemplateRegistry } from "./index"; // Import from index to ensure templates are registered
import { DefaultSection } from "./DefaultSection";
import type { PageData, PageSection, TemplateConfig } from "./TemplateRegistry";

interface TemplateRendererProps {
  templateKey: string;
  pageData: PageData;
  className?: string;
}

// Section wrapper component that handles common section functionality
interface SectionWrapperProps {
  section: PageSection;
  children: React.ReactNode;
  template: TemplateConfig;
}

function SectionWrapper({ section, children, template }: SectionWrapperProps) {
  const sectionSettings = section.settings || {};
  
  const wrapperStyles: React.CSSProperties = {
    backgroundColor: sectionSettings.backgroundColor,
    padding: sectionSettings.padding,
    margin: sectionSettings.margin,
  };

  const containerClass = sectionSettings.fullWidth 
    ? "w-full" 
    : `container mx-auto ${template.layout.containerPadding || "px-4"}`;

  return (
    <section 
      className={`section-${section.type} ${sectionSettings.animation || ""}`}
      style={Object.keys(wrapperStyles).length > 0 ? wrapperStyles : undefined}
      data-section-id={section.id}
      data-section-type={section.type}
      data-testid={`section-${section.type}`}
    >
      <div className={containerClass}>
        {children}
      </div>
    </section>
  );
}

export function TemplateRenderer({ templateKey, pageData, className = "" }: TemplateRendererProps) {
  // Get template configuration
  const template = useMemo(() => {
    const foundTemplate = TemplateRegistry.getTemplate(templateKey);
    if (!foundTemplate) {
      console.warn(`Template "${templateKey}" not found, using default template`);
      return TemplateRegistry.getTemplate("default") || {
        key: "fallback",
        name: "Fallback Template",
        description: "Basic fallback template",
        sections: {},
        layout: {
          maxWidth: "1200px",
          spacing: "2rem",
          containerPadding: "px-4",
        },
        features: [],
      };
    }
    return foundTemplate;
  }, [templateKey]);

  // Convert site theme data to ThemeConfig
  const themeConfig = useMemo((): Partial<ThemeConfig> | undefined => {
    if (!pageData.site?.theme && !pageData.salon.primaryColor) {
      return undefined;
    }

    const theme: Partial<ThemeConfig> = {};
    
    // Apply salon brand colors if available
    if (pageData.salon.primaryColor || pageData.salon.secondaryColor) {
      theme.colors = {
        primary: pageData.salon.primaryColor || "#f97316",
        secondary: pageData.salon.secondaryColor || "#f3f4f6",
      } as any;
    }

    // Apply site theme configuration if available
    if (pageData.site?.theme) {
      const siteTheme = pageData.site.theme;
      
      if (siteTheme.colors) {
        theme.colors = { ...theme.colors, ...siteTheme.colors };
      }
      
      if (siteTheme.typography) {
        theme.typography = siteTheme.typography;
      }
      
      if (siteTheme.spacing) {
        theme.spacing = siteTheme.spacing;
      }

      if (siteTheme.borderRadius) {
        theme.borderRadius = siteTheme.borderRadius;
      }

      if (siteTheme.shadows) {
        theme.shadows = siteTheme.shadows;
      }
    }

    return Object.keys(theme).length > 0 ? theme : undefined;
  }, [pageData.site?.theme, pageData.salon.primaryColor, pageData.salon.secondaryColor]);

  // Auto-generate sections based on available data and page type
  const getEnhancedSections = () => {
    let sections = pageData.sections || [];
    
    // For home pages with minimal sections, auto-populate with available data
    if (pageData.seo?.pageName === "home" && sections.length <= 1) {
      const autoSections = [];
      
      // Keep existing hero section if it exists
      const existingHero = sections.find(s => s.type === "hero");
      if (existingHero) {
        autoSections.push(existingHero);
      } else {
        // Create default hero section
        autoSections.push({
          id: "auto-hero",
          type: "hero",
          data: {
            title: pageData.salon.name,
            subtitle: "EXPERIENCE PREMIUM BEAUTY SERVICES",
            description: pageData.salon.description || "Transform your look with our expert stylists and premium treatments in a luxurious setting.",
            primaryCTA: {
              text: "Book Appointment",
              link: "/booking",
              style: "primary"
            },
            secondaryCTA: {
              text: "View Services",
              link: "/services",
              style: "outline"
            },
            backgroundType: "gradient",
            showTrustBadges: true,
            showContactInfo: true,
            showOpenHours: true,
            height: "large"
          }
        });
      }
      
      // Add featured services if available
      if (pageData.featuredServices && pageData.featuredServices.length > 0) {
        autoSections.push({
          id: "auto-services",
          type: "services",
          data: {
            title: "Our Featured Services",
            description: "Discover our range of professional beauty and wellness treatments",
            showPricing: true,
            showDuration: true,
            showBookingButton: true,
            layout: "grid",
            columns: 3
          }
        });
      }
      
      // Add staff section if available
      if (pageData.staff && pageData.staff.length > 0) {
        autoSections.push({
          id: "auto-staff",
          type: "staff",
          data: {
            title: "Meet Our Team",
            description: "Our experienced professionals are here to help you look and feel your best",
            layout: "grid",
            columns: 3,
            showBio: true,
            showSpecialties: true
          }
        });
      }
      
      // Add testimonials if available
      if (pageData.testimonials && pageData.testimonials.length > 0) {
        autoSections.push({
          id: "auto-testimonials",
          type: "testimonials",
          data: {
            title: "What Our Clients Say",
            description: "Read reviews from our satisfied customers",
            layout: "carousel",
            showRating: true
          }
        });
      }
      
      // Add booking CTA section
      autoSections.push({
        id: "auto-booking-cta",
        type: "contact",
        data: {
          title: "Ready to Transform Your Look?",
          description: "Book your appointment today and experience our premium services",
          ctaText: "Book Now",
          ctaLink: "/booking",
          showContactInfo: true,
          backgroundColor: "primary"
        }
      });
      
      return autoSections;
    }
    
    return sections;
  };
  
  // Render sections
  const renderSections = () => {
    const sectionsToRender = getEnhancedSections();
    
    if (!sectionsToRender || sectionsToRender.length === 0) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              {pageData.salon.name}
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              {pageData.salon.description || "Welcome to our salon"}
            </p>
            <p className="text-gray-500">
              No page sections configured. Please configure your page content.
            </p>
          </div>
        </div>
      );
    }

    return sectionsToRender.map((section) => {
      const SectionComponent = TemplateRegistry.getSection(section.type) || DefaultSection;
      
      return (
        <SectionWrapper 
          key={section.id} 
          section={section} 
          template={template}
        >
          <SectionComponent 
            data={{ 
              ...section.data, 
              salon: pageData.salon,
              services: pageData.featuredServices,
              staff: pageData.staff,
              testimonials: pageData.testimonials
            }}
            theme={themeConfig}
            className={template.layout.spacing}
          />
        </SectionWrapper>
      );
    });
  };

  // Template container styles
  const containerStyles: React.CSSProperties = {
    maxWidth: template.layout.maxWidth,
  };

  const content = (
    <div 
      className={`template-${template.key} ${className}`}
      style={template.layout.maxWidth ? containerStyles : undefined}
      data-template={template.key}
      data-testid="template-renderer"
    >
      {renderSections()}
    </div>
  );

  // Wrap with ThemeProvider if theme is configured
  if (themeConfig) {
    return (
      <ThemeProvider initialTheme={themeConfig}>
        {content}
      </ThemeProvider>
    );
  }

  return content;
}

// Export helper function to check if template exists
export function isTemplateAvailable(templateKey: string): boolean {
  return TemplateRegistry.hasTemplate(templateKey);
}

// Export helper to get available templates
export function getAvailableTemplates() {
  return TemplateRegistry.getTemplateOptions();
}