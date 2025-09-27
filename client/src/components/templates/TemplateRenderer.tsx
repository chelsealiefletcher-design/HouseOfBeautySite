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

  // Render sections
  const renderSections = () => {
    if (!pageData.sections || pageData.sections.length === 0) {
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

    return pageData.sections.map((section) => {
      const SectionComponent = TemplateRegistry.getSection(section.type) || DefaultSection;
      
      return (
        <SectionWrapper 
          key={section.id} 
          section={section} 
          template={template}
        >
          <SectionComponent 
            data={{ ...section.data, salon: pageData.salon }}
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