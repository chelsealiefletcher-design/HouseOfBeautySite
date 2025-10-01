import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";

// Theme interface definitions
export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  accent: string;
  border: string;
}

export interface ThemeTypography {
  fontFamily: string;
  headingFont?: string;
  fontSize: {
    xs: string;
    sm: string;
    base: string;
    lg: string;
    xl: string;
    "2xl": string;
    "3xl": string;
    "4xl": string;
  };
  fontWeight: {
    normal: string;
    medium: string;
    semibold: string;
    bold: string;
  };
}

export interface ThemeSpacing {
  xs: string;
  sm: string;
  md: string;
  lg: string;
  xl: string;
  "2xl": string;
  "3xl": string;
}

export interface ThemeConfig {
  colors: ThemeColors;
  typography: ThemeTypography;
  spacing: ThemeSpacing;
  borderRadius: string;
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
}

// Default theme configuration
const defaultTheme: ThemeConfig = {
  colors: {
    primary: "#f97316", // orange-500
    secondary: "#f3f4f6", // gray-100
    background: "#ffffff",
    surface: "#f8fafc", // slate-50
    text: "#1f2937", // gray-800
    textSecondary: "#6b7280", // gray-500
    accent: "#3b82f6", // blue-500
    border: "#e5e7eb", // gray-200
  },
  typography: {
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    headingFont: "Playfair Display, Georgia, serif",
    fontSize: {
      xs: "0.75rem",
      sm: "0.875rem",
      base: "1rem",
      lg: "1.125rem",
      xl: "1.25rem",
      "2xl": "1.5rem",
      "3xl": "1.875rem",
      "4xl": "2.25rem",
    },
    fontWeight: {
      normal: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
    },
  },
  spacing: {
    xs: "0.5rem",
    sm: "1rem",
    md: "1.5rem",
    lg: "2rem",
    xl: "3rem",
    "2xl": "4rem",
    "3xl": "6rem",
  },
  borderRadius: "0.5rem",
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  },
};

// Theme context
interface ThemeContextType {
  theme: ThemeConfig;
  setTheme: (theme: Partial<ThemeConfig>) => void;
  mode: "light" | "dark";
  setMode: (mode: "light" | "dark") => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Hook to use theme
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

// Utility to convert hex to RGB
function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "0, 0, 0";
  
  const r = parseInt(result[1], 16);
  const g = parseInt(result[2], 16);
  const b = parseInt(result[3], 16);
  
  return `${r}, ${g}, ${b}`;
}

// Generate CSS variables from theme
function generateCSSVariables(theme: ThemeConfig): Record<string, string> {
  return {
    // Colors
    "--theme-primary": theme.colors.primary,
    "--theme-primary-rgb": hexToRgb(theme.colors.primary),
    "--theme-secondary": theme.colors.secondary,
    "--theme-secondary-rgb": hexToRgb(theme.colors.secondary),
    "--theme-background": theme.colors.background,
    "--theme-background-rgb": hexToRgb(theme.colors.background),
    "--theme-surface": theme.colors.surface,
    "--theme-surface-rgb": hexToRgb(theme.colors.surface),
    "--theme-text": theme.colors.text,
    "--theme-text-rgb": hexToRgb(theme.colors.text),
    "--theme-text-secondary": theme.colors.textSecondary,
    "--theme-text-secondary-rgb": hexToRgb(theme.colors.textSecondary),
    "--theme-accent": theme.colors.accent,
    "--theme-accent-rgb": hexToRgb(theme.colors.accent),
    "--theme-border": theme.colors.border,
    "--theme-border-rgb": hexToRgb(theme.colors.border),
    
    // Typography
    "--theme-font-family": theme.typography.fontFamily,
    "--theme-heading-font": theme.typography.headingFont || theme.typography.fontFamily,
    "--theme-font-size-xs": theme.typography.fontSize.xs,
    "--theme-font-size-sm": theme.typography.fontSize.sm,
    "--theme-font-size-base": theme.typography.fontSize.base,
    "--theme-font-size-lg": theme.typography.fontSize.lg,
    "--theme-font-size-xl": theme.typography.fontSize.xl,
    "--theme-font-size-2xl": theme.typography.fontSize["2xl"],
    "--theme-font-size-3xl": theme.typography.fontSize["3xl"],
    "--theme-font-size-4xl": theme.typography.fontSize["4xl"],
    "--theme-font-weight-normal": theme.typography.fontWeight.normal,
    "--theme-font-weight-medium": theme.typography.fontWeight.medium,
    "--theme-font-weight-semibold": theme.typography.fontWeight.semibold,
    "--theme-font-weight-bold": theme.typography.fontWeight.bold,
    
    // Spacing
    "--theme-spacing-xs": theme.spacing.xs,
    "--theme-spacing-sm": theme.spacing.sm,
    "--theme-spacing-md": theme.spacing.md,
    "--theme-spacing-lg": theme.spacing.lg,
    "--theme-spacing-xl": theme.spacing.xl,
    "--theme-spacing-2xl": theme.spacing["2xl"],
    "--theme-spacing-3xl": theme.spacing["3xl"],
    
    // Border radius and shadows
    "--theme-border-radius": theme.borderRadius,
    "--theme-shadow-sm": theme.shadows.sm,
    "--theme-shadow-md": theme.shadows.md,
    "--theme-shadow-lg": theme.shadows.lg,
  };
}

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: Partial<ThemeConfig>;
  className?: string;
}

export function ThemeProvider({ children, initialTheme, className = "" }: ThemeProviderProps) {
  // Dark mode state with localStorage initialization
  const [mode, setModeState] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const stored = localStorage.getItem("themeMode");
    return stored === "dark" ? "dark" : "light";
  });

  // Merge initial theme with defaults
  const mergedTheme = useMemo(() => {
    if (!initialTheme) return defaultTheme;
    
    return {
      colors: { ...defaultTheme.colors, ...initialTheme.colors },
      typography: { 
        ...defaultTheme.typography, 
        ...initialTheme.typography,
        fontSize: { ...defaultTheme.typography.fontSize, ...initialTheme.typography?.fontSize },
        fontWeight: { ...defaultTheme.typography.fontWeight, ...initialTheme.typography?.fontWeight },
      },
      spacing: { ...defaultTheme.spacing, ...initialTheme.spacing },
      borderRadius: initialTheme.borderRadius || defaultTheme.borderRadius,
      shadows: { ...defaultTheme.shadows, ...initialTheme.shadows },
    };
  }, [initialTheme]);

  const [theme, setThemeState] = useState<ThemeConfig>(mergedTheme);

  // Update theme function
  const setTheme = (newTheme: Partial<ThemeConfig>) => {
    setThemeState(prev => ({
      colors: { ...prev.colors, ...newTheme.colors },
      typography: { 
        ...prev.typography, 
        ...newTheme.typography,
        fontSize: { ...prev.typography.fontSize, ...newTheme.typography?.fontSize },
        fontWeight: { ...prev.typography.fontWeight, ...newTheme.typography?.fontWeight },
      },
      spacing: { ...prev.spacing, ...newTheme.spacing },
      borderRadius: newTheme.borderRadius || prev.borderRadius,
      shadows: { ...prev.shadows, ...newTheme.shadows },
    }));
  };

  // Dark mode functions
  const setMode = (newMode: "light" | "dark") => {
    setModeState(newMode);
    localStorage.setItem("themeMode", newMode);
  };

  const toggleMode = () => {
    setMode(mode === "light" ? "dark" : "light");
  };

  // Toggle dark class on document.documentElement
  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);

  // Apply CSS variables to root element
  useEffect(() => {
    const root = document.documentElement;
    const cssVariables = generateCSSVariables(theme);
    
    Object.entries(cssVariables).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });
    
    // Cleanup function to remove variables when component unmounts
    return () => {
      Object.keys(cssVariables).forEach(property => {
        root.style.removeProperty(property);
      });
    };
  }, [theme]);

  const contextValue = {
    theme,
    setTheme,
    mode,
    setMode,
    toggleMode,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      <div 
        className={`theme-provider ${className}`}
        data-testid="theme-provider"
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

// Utility component for applying theme styles
interface ThemedProps {
  children: ReactNode;
  variant?: "primary" | "secondary" | "accent";
  className?: string;
}

export function Themed({ children, variant = "primary", className = "" }: ThemedProps) {
  const { theme } = useTheme();
  
  const getVariantStyles = () => {
    switch (variant) {
      case "primary":
        return {
          color: theme.colors.primary,
        };
      case "secondary":
        return {
          color: theme.colors.secondary,
        };
      case "accent":
        return {
          color: theme.colors.accent,
        };
      default:
        return {};
    }
  };

  return (
    <span 
      className={className} 
      style={getVariantStyles()}
      data-testid={`themed-${variant}`}
    >
      {children}
    </span>
  );
}

// Export default theme for reference
export { defaultTheme };