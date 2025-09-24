import type { ThemeConfig } from "@/providers/ThemeProvider";

// Base interfaces for template system
export interface SectionProps {
  data?: any;
  theme?: Partial<ThemeConfig>;
  className?: string;
}

export interface SectionComponent {
  (props: SectionProps): JSX.Element;
}

export interface PageSection {
  id: string;
  type: string;
  data: any;
  settings?: {
    backgroundColor?: string;
    padding?: string;
    margin?: string;
    fullWidth?: boolean;
    animation?: string;
  };
}

export interface TemplateConfig {
  key: string;
  name: string;
  description: string;
  preview?: string;
  sections: {
    [sectionType: string]: SectionComponent;
  };
  layout: {
    maxWidth?: string;
    spacing?: string;
    containerPadding?: string;
  };
  features: string[];
}

export interface PageData {
  salon: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    email?: string;
    phone?: string;
    address?: string;
    logoUrl?: string;
    bannerUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
  };
  site?: {
    templateKey: string;
    theme: any;
    navigation: any;
    footer: any;
  };
  pages?: Array<{
    id: string;
    slug: string;
    title: string;
    type: string;
  }>;
  sections?: PageSection[];
  featuredServices?: any[];
  staff?: any[];
  testimonials?: any[];
  seo?: any;
}

// Template registry class
class TemplateRegistryClass {
  private templates = new Map<string, TemplateConfig>();
  private sections = new Map<string, SectionComponent>();

  // Register a template
  registerTemplate(config: TemplateConfig): void {
    this.templates.set(config.key, config);
    
    // Register all sections from this template
    Object.entries(config.sections).forEach(([sectionType, component]) => {
      this.sections.set(sectionType, component);
    });
  }

  // Get a template by key
  getTemplate(key: string): TemplateConfig | undefined {
    return this.templates.get(key);
  }

  // Get all available templates
  getTemplates(): TemplateConfig[] {
    return Array.from(this.templates.values());
  }

  // Get a section component by type
  getSection(type: string): SectionComponent | undefined {
    return this.sections.get(type);
  }

  // Get all available section types
  getSectionTypes(): string[] {
    return Array.from(this.sections.keys());
  }

  // Check if template exists
  hasTemplate(key: string): boolean {
    return this.templates.has(key);
  }

  // Check if section type exists
  hasSection(type: string): boolean {
    return this.sections.has(type);
  }

  // Get template names for UI
  getTemplateOptions(): Array<{ key: string; name: string; description: string }> {
    return Array.from(this.templates.values()).map(template => ({
      key: template.key,
      name: template.name,
      description: template.description,
    }));
  }
}

// Export singleton instance
export const TemplateRegistry = new TemplateRegistryClass();

// Note: DefaultSection is imported directly by components that need it 
// to avoid circular dependency issues

// Helper function to create default section data
export const createDefaultSection = (data: any) => ({
  type: data?.type || 'unknown',
  data: data
});

// Export types for use in other components
export type { SectionProps, SectionComponent, PageSection, TemplateConfig, PageData };