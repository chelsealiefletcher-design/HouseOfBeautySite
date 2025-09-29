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
    
    // For home pages, enhance with professional sections 
    if (pageData.seo?.pageName === "home") {
      const autoSections = [];
      
      // Replace basic hero sections with professional ones
      const existingHero = sections.find(s => s.type === "hero");
      const isBasicHero = existingHero && (
        !existingHero.content?.primaryCTA || 
        !existingHero.content?.backgroundImage || 
        existingHero.content?.backgroundType === "gradient"
      );
      
      if (existingHero && !isBasicHero) {
        // Keep sophisticated hero sections as-is
        autoSections.push(existingHero);
      } else {
        // Create professional hero section (replacing basic ones)
        autoSections.push({
          id: "auto-hero-professional",
          type: "hero", 
          content: {
            title: pageData.salon.name,
            subtitle: "LUXURY BEAUTY & WELLNESS EXPERIENCE",
            description: pageData.salon.description || "Experience the finest in beauty and wellness with our expert team, premium products, and luxurious atmosphere designed for your complete transformation.",
            primaryCTA: {
              text: "Book Your Experience",
              link: `/site/${pageData.salon.slug}/booking`,
              style: "primary"
            },
            secondaryCTA: {
              text: "Explore Services",
              link: `/site/${pageData.salon.slug}/services`, 
              style: "outline"
            },
            backgroundImage: "/attached_assets/stock_images/luxury_beauty_salon__faee1ef1.jpg",
            backgroundType: "image",
            overlay: true,
            overlayOpacity: 0.4,
            showTrustBadges: true,
            showContactInfo: true,
            showOpenHours: true,
            height: "large",
            textColor: "white"
          }
        });
      }
      
      // Add featured services if available
      if (pageData.featuredServices && pageData.featuredServices.length > 0) {
        autoSections.push({
          id: "auto-services",
          type: "services",
          content: {
            title: "Our Signature Services",
            subtitle: "PREMIUM TREATMENTS",
            description: "Indulge in our carefully curated selection of luxury beauty and wellness treatments, performed by expert professionals using only the finest products.",
            showPricing: true,
            showDuration: true, 
            showBookingButton: true,
            showCategories: true,
            layout: "grid",
            columns: 3,
            maxItems: 6
          }
        });
      }
      
      // Add staff section if available
      if (pageData.staff && pageData.staff.length > 0) {
        autoSections.push({
          id: "auto-staff",
          type: "staff",
          content: {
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
          content: {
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
              ...section.content, 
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