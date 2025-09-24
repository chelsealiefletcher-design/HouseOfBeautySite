import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Eye, Check } from "lucide-react";

interface TemplateOption {
  key: string;
  name: string;
  description: string;
  features: string[];
  preview: string;
  popular?: boolean;
}

const templates: TemplateOption[] = [
  {
    key: "default",
    name: "Default Template",
    description: "A balanced design perfect for most salons with all essential sections",
    features: ["Hero section", "Services showcase", "About section", "Staff highlights", "Contact form", "Booking integration"],
    preview: "/api/templates/default/preview.jpg",
    popular: true,
  },
  {
    key: "minimal",
    name: "Minimal Template",
    description: "Clean and modern design focusing on simplicity and elegance",
    features: ["Clean layout", "Typography focus", "Minimal animations", "Mobile-first design", "Fast loading"],
    preview: "/api/templates/minimal/preview.jpg",
  },
  {
    key: "gallery",
    name: "Gallery Template",
    description: "Showcase your work with a beautiful image gallery and portfolio",
    features: ["Image galleries", "Before/after showcase", "Portfolio sections", "Visual storytelling", "Instagram integration"],
    preview: "/api/templates/gallery/preview.jpg",
  },
];

interface TemplateSelectorProps {
  selectedTemplate: string;
  onTemplateChange: (templateKey: string) => void;
  disabled?: boolean;
}

export function TemplateSelector({ selectedTemplate, onTemplateChange, disabled }: TemplateSelectorProps) {
  const [previewTemplate, setPreviewTemplate] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Choose Your Template</h3>
        <p className="text-sm text-muted-foreground">
          Select a template that best represents your salon's style and personality
        </p>
      </div>

      <RadioGroup
        value={selectedTemplate}
        onValueChange={onTemplateChange}
        disabled={disabled}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {templates.map((template) => (
          <div key={template.key} className="relative">
            <Card className={`cursor-pointer transition-all hover:shadow-md ${
              selectedTemplate === template.key ? 'ring-2 ring-primary' : ''
            }`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value={template.key} id={template.key} className="sr-only" />
                    <Label htmlFor={template.key} className="font-semibold cursor-pointer">
                      {template.name}
                    </Label>
                    {template.popular && (
                      <Badge variant="secondary" className="text-xs">Popular</Badge>
                    )}
                  </div>
                  {selectedTemplate === template.key && (
                    <Check className="h-5 w-5 text-primary" data-testid={`check-${template.key}`} />
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{template.description}</p>
              </CardHeader>
              
              <CardContent>
                {/* Template Preview */}
                <div className="relative mb-4 rounded-lg overflow-hidden border bg-muted aspect-video flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-primary/10 rounded-lg mx-auto mb-2 flex items-center justify-center">
                      <Eye className="h-8 w-8 text-primary/50" />
                    </div>
                    <p className="text-sm text-muted-foreground">Template Preview</p>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Features:</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {template.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <Check className="h-3 w-3 mr-2 text-green-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Actions */}
                <div className="mt-4 flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setPreviewTemplate(template.key)}
                    data-testid={`button-preview-${template.key}`}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Preview
                  </Button>
                  <Label htmlFor={template.key} asChild>
                    <Button
                      variant={selectedTemplate === template.key ? "default" : "secondary"}
                      size="sm"
                      className="flex-1"
                      data-testid={`button-select-${template.key}`}
                    >
                      {selectedTemplate === template.key ? "Selected" : "Select"}
                    </Button>
                  </Label>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </RadioGroup>

      {/* Template Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Template Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Feature</th>
                  {templates.map((template) => (
                    <th key={template.key} className="text-center py-2 px-2">
                      {template.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2">Mobile Responsive</td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">SEO Optimized</td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">Image Gallery</td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2 text-muted-foreground">Basic</td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">Booking Integration</td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  <td className="text-center py-2"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-2">Customization Level</td>
                  <td className="text-center py-2 text-muted-foreground">High</td>
                  <td className="text-center py-2 text-muted-foreground">Medium</td>
                  <td className="text-center py-2 text-muted-foreground">High</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Preview Modal would go here */}
      {previewTemplate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold">Template Preview: {templates.find(t => t.key === previewTemplate)?.name}</h3>
              <Button variant="ghost" size="sm" onClick={() => setPreviewTemplate(null)}>
                ×
              </Button>
            </div>
            <div className="p-4 flex items-center justify-center h-96 bg-muted">
              <p className="text-muted-foreground">Template preview would be rendered here</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}