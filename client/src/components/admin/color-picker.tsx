import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Palette, Eye, RotateCcw } from "lucide-react";

interface ColorTheme {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  description: string;
}

const predefinedThemes: ColorTheme[] = [
  {
    name: "Professional Blue",
    primaryColor: "#3B82F6",
    secondaryColor: "#1E293B",
    accentColor: "#F59E0B",
    description: "Trust and professionalism",
  },
  {
    name: "Elegant Rose",
    primaryColor: "#EC4899",
    secondaryColor: "#1F2937",
    accentColor: "#10B981",
    description: "Feminine and sophisticated",
  },
  {
    name: "Modern Purple",
    primaryColor: "#8B5CF6",
    secondaryColor: "#374151",
    accentColor: "#F97316",
    description: "Creative and modern",
  },
  {
    name: "Natural Green",
    primaryColor: "#10B981",
    secondaryColor: "#1F2937",
    accentColor: "#F59E0B",
    description: "Organic and calming",
  },
  {
    name: "Luxury Gold",
    primaryColor: "#F59E0B",
    secondaryColor: "#1C1917",
    accentColor: "#DC2626",
    description: "Premium and luxurious",
  },
  {
    name: "Minimalist Gray",
    primaryColor: "#6B7280",
    secondaryColor: "#111827",
    accentColor: "#3B82F6",
    description: "Clean and understated",
  },
];

interface ColorPickerProps {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  onChange: (colors: { primaryColor: string; secondaryColor: string; accentColor: string }) => void;
  disabled?: boolean;
}

export function ColorPicker({ primaryColor, secondaryColor, accentColor, onChange, disabled }: ColorPickerProps) {
  const [activeTab, setActiveTab] = useState("presets");
  const [customColors, setCustomColors] = useState({
    primaryColor,
    secondaryColor,
    accentColor,
  });

  const applyTheme = (theme: ColorTheme) => {
    onChange({
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      accentColor: theme.accentColor,
    });
  };

  const applyCustomColors = () => {
    onChange(customColors);
  };

  const resetToDefault = () => {
    const defaultColors = {
      primaryColor: "#3B82F6",
      secondaryColor: "#1E293B",
      accentColor: "#F59E0B",
    };
    setCustomColors(defaultColors);
    onChange(defaultColors);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Color Theme</h3>
        <p className="text-sm text-muted-foreground">
          Choose colors that reflect your salon's brand and personality
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="presets">Preset Themes</TabsTrigger>
          <TabsTrigger value="custom">Custom Colors</TabsTrigger>
        </TabsList>

        <TabsContent value="presets" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {predefinedThemes.map((theme, index) => (
              <Card
                key={index}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  primaryColor === theme.primaryColor &&
                  secondaryColor === theme.secondaryColor &&
                  accentColor === theme.accentColor
                    ? 'ring-2 ring-primary'
                    : ''
                }`}
                onClick={() => !disabled && applyTheme(theme)}
                data-testid={`theme-preset-${index}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium">{theme.name}</CardTitle>
                    {primaryColor === theme.primaryColor &&
                     secondaryColor === theme.secondaryColor &&
                     accentColor === theme.accentColor && (
                      <Badge variant="default" className="text-xs">Active</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{theme.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex space-x-2 mb-3">
                    <div
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: theme.primaryColor }}
                      title="Primary Color"
                    />
                    <div
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: theme.secondaryColor }}
                      title="Secondary Color"
                    />
                    <div
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: theme.accentColor }}
                      title="Accent Color"
                    />
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      !disabled && applyTheme(theme);
                    }}
                    disabled={disabled}
                  >
                    <Palette className="h-4 w-4 mr-1" />
                    Apply Theme
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Custom Color Selection</CardTitle>
              <p className="text-sm text-muted-foreground">
                Create your own unique color scheme
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Primary Color</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="primary-color"
                      type="color"
                      value={customColors.primaryColor}
                      onChange={(e) => setCustomColors({ ...customColors, primaryColor: e.target.value })}
                      className="w-16 h-10 p-1 border rounded"
                      disabled={disabled}
                      data-testid="input-custom-primary"
                    />
                    <Input
                      value={customColors.primaryColor}
                      onChange={(e) => setCustomColors({ ...customColors, primaryColor: e.target.value })}
                      placeholder="#3B82F6"
                      className="flex-1"
                      disabled={disabled}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Main brand color for buttons and accents</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Secondary Color</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="secondary-color"
                      type="color"
                      value={customColors.secondaryColor}
                      onChange={(e) => setCustomColors({ ...customColors, secondaryColor: e.target.value })}
                      className="w-16 h-10 p-1 border rounded"
                      disabled={disabled}
                      data-testid="input-custom-secondary"
                    />
                    <Input
                      value={customColors.secondaryColor}
                      onChange={(e) => setCustomColors({ ...customColors, secondaryColor: e.target.value })}
                      placeholder="#1E293B"
                      className="flex-1"
                      disabled={disabled}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Secondary color for text and backgrounds</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accent-color">Accent Color</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="accent-color"
                      type="color"
                      value={customColors.accentColor}
                      onChange={(e) => setCustomColors({ ...customColors, accentColor: e.target.value })}
                      className="w-16 h-10 p-1 border rounded"
                      disabled={disabled}
                      data-testid="input-custom-accent"
                    />
                    <Input
                      value={customColors.accentColor}
                      onChange={(e) => setCustomColors({ ...customColors, accentColor: e.target.value })}
                      placeholder="#F59E0B"
                      className="flex-1"
                      disabled={disabled}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Accent color for highlights and CTAs</p>
                </div>
              </div>

              <div className="flex space-x-4">
                <Button
                  onClick={applyCustomColors}
                  disabled={disabled}
                  data-testid="button-apply-custom-colors"
                >
                  <Palette className="h-4 w-4 mr-2" />
                  Apply Custom Colors
                </Button>
                <Button
                  variant="outline"
                  onClick={resetToDefault}
                  disabled={disabled}
                  data-testid="button-reset-colors"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Live Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Eye className="h-5 w-5 mr-2" />
            Color Preview
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            See how your colors will look on your website
          </p>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg p-6 space-y-4" style={{ backgroundColor: '#FFFFFF' }}>
            {/* Header Preview */}
            <div 
              className="rounded-lg p-4 text-white"
              style={{ backgroundColor: primaryColor }}
            >
              <h3 className="font-semibold text-lg">Your Salon Name</h3>
              <p className="text-sm opacity-90">Welcome to our beautiful salon</p>
            </div>

            {/* Content Preview */}
            <div className="space-y-4">
              <div 
                className="p-4 rounded-lg text-white"
                style={{ backgroundColor: secondaryColor }}
              >
                <h4 className="font-medium mb-2">About Our Services</h4>
                <p className="text-sm opacity-90">
                  We provide premium beauty services in a relaxing environment.
                </p>
              </div>

              {/* Button Preview */}
              <div className="flex space-x-4">
                <button
                  className="px-4 py-2 rounded-lg text-white font-medium"
                  style={{ backgroundColor: accentColor }}
                >
                  Book Appointment
                </button>
                <button
                  className="px-4 py-2 rounded-lg border font-medium"
                  style={{ 
                    borderColor: primaryColor,
                    color: primaryColor 
                  }}
                >
                  Learn More
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}