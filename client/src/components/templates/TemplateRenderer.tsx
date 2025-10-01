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
      console.warn(`Template "${templateKey}" not found, using premium salon template`);
      return TemplateRegistry.getTemplate("premium-salon") || TemplateRegistry.getTemplate("default") || {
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

  // Render sections with visual editor taking priority
  const getEnhancedSections = () => {
    let sections = pageData.sections || [];
    
    // If there are visual editor sections, use them as-is (salon owner has full control)
    if (sections && sections.length > 0) {
      // Sort sections by order if specified
      return sections.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    
    // Only auto-generate sections if NO sections are configured via visual editor
    if (pageData.seo?.pageName === "home") {
      const autoSections = [];
      
      // Create professional hero section with premium styling
      autoSections.push({
        id: "auto-hero-premium",
        type: "hero", 
        order: 0,
        content: {
          title: pageData.salon.name,
          subtitle: "LUXURY BEAUTY & WELLNESS EXPERIENCE",
          description: pageData.salon.description || "Experience world-class beauty treatments in a luxurious setting. Our expert team delivers exceptional results using premium products and proven techniques.",
          primaryCTA: {
            text: "Book Your Experience",
            link: `/site/${pageData.salon.slug}/booking`,
            style: "primary"
          },
          secondaryCTA: {
            text: "View Services",
            link: `/site/${pageData.salon.slug}/services`, 
            style: "outline"
          },
          backgroundType: "gradient",
          overlay: false,
          showTrustBadges: true,
          showContactInfo: false,
          height: "large",
          textColor: "white"
        }
      });
      
      // Add premium services section
      if (pageData.featuredServices && pageData.featuredServices.length > 0) {
        autoSections.push({
          id: "auto-services-premium",
          type: "services",
          order: 1,
          content: {
            title: "Our Services",
            subtitle: "PREMIUM TREATMENTS",
            description: "Discover our expertly crafted treatments designed to enhance your natural beauty and leave you feeling refreshed and confident.",
            showPricing: true,
            showDuration: true, 
            showBookingButton: true,
            layout: "grid",
            columns: 3,
            maxItems: 6
          }
        });
      }
      
      // Add testimonials section (always show, even without custom testimonials)
      autoSections.push({
        id: "auto-testimonials",
        type: "testimonials",
        order: 2,
        content: {
          title: "What Our Clients Say",
          subtitle: "CLIENT REVIEWS",
          description: "Don't just take our word for it - hear from our satisfied clients",
          layout: "grid"
        }
      });
      
      // Add staff section if staff exists
      if (pageData.staff && pageData.staff.length > 0) {
        autoSections.push({
          id: "auto-staff-premium",
          type: "staff",
          order: 3,
          content: {
            title: "Meet Our Experts",
            subtitle: "OUR TEAM",
            description: "Our talented professionals bring years of experience and passion to every appointment",
            layout: "grid",
            columns: 3,
            showBio: false,
            showSpecialties: true
          }
        });
      }
      
      // Add location/contact section
      autoSections.push({
        id: "auto-location",
        type: "location",
        order: 4,
        content: {
          title: "Visit Us",
          subtitle: "FIND US",
          description: "Come experience luxury beauty treatments in our stunning salon",
          showMap: true,
          showHours: true
        }
      });
      
      return autoSections;
    }
    
    // Auto-generate booking section for booking pages
    if (pageData.seo?.pageName === "booking") {
      const autoSections = [];
      
      // Type assertion for booking-specific properties added by PublicSalonBooking
      const bookingPageData = pageData as PageData & {
        services?: any[];
        onBookingSubmit?: (data: any) => void;
        onMultiTreatmentBookingSubmit?: (cartData: any[], customerData: any) => void;
        preSelectedService?: string;
        preSelectedStaff?: string;
        isSubmittingBooking?: boolean;
      };
      
      // Create professional booking section with enhanced widget
      autoSections.push({
        id: "auto-booking-enhanced",
        type: "custom", // Use "custom" type since "enhanced-booking" may not be in enum
        order: 0,
        content: {
          componentType: "enhanced-booking", // Store actual component type in content
          title: `Book Your ${pageData.salon.name} Experience`,
          subtitle: "SCHEDULE YOUR PERFECT APPOINTMENT",
          description: "Select your preferred treatments and schedule your appointment. Choose from individual services or create a personalized multi-treatment experience.",
          showQuickBooking: true,
          enableMultiTreatmentBooking: true,
          services: bookingPageData.services || [],
          staff: pageData.staff || [],
          onBookingSubmit: bookingPageData.onBookingSubmit,
          onMultiTreatmentBookingSubmit: bookingPageData.onMultiTreatmentBookingSubmit,
          preSelectedService: bookingPageData.preSelectedService,
          preSelectedStaff: bookingPageData.preSelectedStaff,
          isSubmitting: bookingPageData.isSubmittingBooking,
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
      // For custom sections with componentType, use that for component lookup
      const componentType = section.content?.componentType || section.type;
      const SectionComponent = TemplateRegistry.getSection(componentType) || DefaultSection;
      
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