import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Globe,
  Eye,
  Edit,
  Save,
  Palette,
  Type,
  Image,
  Settings,
  ExternalLink,
  Smartphone,
  Monitor,
  Tablet,
  Layout,
  FileEdit,
} from "lucide-react";
import { VisualPageEditor } from "./VisualPageEditor";

interface SalonSite {
  id: string;
  salonId: string;
  templateKey: string;
  theme: any;
  seo: any;
  navigation: any;
  footer: any;
  published: boolean;
  updatedAt: string;
}

const websiteSchema = z.object({
  templateKey: z.string().min(1, "Template is required"),
  published: z.boolean(),
  theme: z.object({
    colors: z.object({
      primary: z.string().min(1, "Primary color is required"),
      secondary: z.string().min(1, "Secondary color is required"),
      accent: z.string().optional(),
    }),
    fonts: z.object({
      heading: z.string().optional(),
      body: z.string().optional(),
    }).optional(),
  }).optional(),
  seo: z.object({
    title: z.string().min(1, "SEO title is required"),
    description: z.string().min(1, "SEO description is required"),
    keywords: z.string().optional(),
  }).optional(),
  navigation: z.object({
    items: z.array(z.object({
      label: z.string(),
      url: z.string(),
      order: z.number(),
    })),
  }).optional(),
});

type WebsiteFormData = z.infer<typeof websiteSchema>;

const templates = [
  { id: "modern", name: "Modern", description: "Clean and contemporary design" },
  { id: "classic", name: "Classic", description: "Timeless and elegant style" },
  { id: "minimal", name: "Minimal", description: "Simple and focused layout" },
  { id: "luxury", name: "Luxury", description: "Premium and sophisticated" },
];

export function WebsiteManagement({ salonId }: { salonId: string }) {
  const [isEditing, setIsEditing] = useState(false);
  const [currentView, setCurrentView] = useState<"overview" | "visual-editor">("overview");
  const [editingPage, setEditingPage] = useState<string>("home");
  const { toast } = useToast();

  const { data: website, isLoading } = useQuery<SalonSite>({
    queryKey: [`/api/salons/${salonId}/website`],
    enabled: !!salonId,
  });

  const form = useForm<WebsiteFormData>({
    resolver: zodResolver(websiteSchema),
    defaultValues: {
      templateKey: website?.templateKey || "modern",
      published: website?.published || false,
      theme: {
        colors: {
          primary: website?.theme?.colors?.primary || "#f97316",
          secondary: website?.theme?.colors?.secondary || "#f3f4f6",
          accent: website?.theme?.colors?.accent || "#3b82f6",
        },
        fonts: {
          heading: website?.theme?.fonts?.heading || "Inter",
          body: website?.theme?.fonts?.body || "Inter",
        },
      },
      seo: {
        title: website?.seo?.title || "",
        description: website?.seo?.description || "",
        keywords: website?.seo?.keywords || "",
      },
      navigation: {
        items: website?.navigation?.items || [
          { label: "Home", url: "/", order: 1 },
          { label: "Services", url: "/services", order: 2 },
          { label: "About", url: "/about", order: 3 },
          { label: "Contact", url: "/contact", order: 4 },
        ],
      },
    },
  });

  const updateWebsiteMutation = useMutation({
    mutationFn: async (data: WebsiteFormData) => {
      return await apiRequest(`/api/salons/${salonId}/website`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Website Updated! 🌐",
        description: "Your website settings have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/website`] });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update website",
        variant: "destructive",
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (published: boolean) => {
      return await apiRequest(`/api/salons/${salonId}/website/publish`, {
        method: "POST",
        body: JSON.stringify({ published }),
      });
    },
    onSuccess: (_, published) => {
      toast({
        title: published ? "Website Published! 🚀" : "Website Unpublished",
        description: published 
          ? "Your website is now live and accessible to visitors."
          : "Your website has been taken offline.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/website`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update publication status",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WebsiteFormData) => {
    updateWebsiteMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Show visual page editor if in editing mode
  if (currentView === "visual-editor") {
    return (
      <div className="h-screen">
        <div className="bg-white dark:bg-gray-900 border-b p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => setCurrentView("overview")}
              data-testid="back-to-overview"
            >
              ← Back to Overview
            </Button>
            <h2 className="text-xl font-semibold">
              Editing {editingPage.charAt(0).toUpperCase() + editingPage.slice(1)} Page
            </h2>
          </div>
          <Button
            variant="outline"
            onClick={() => window.open(`/site/${website?.salon?.slug}`, "_blank")}
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview Live Site
          </Button>
        </div>
        <VisualPageEditor
          salonId={salonId}
          pageSlug={editingPage}
          pageType={editingPage as "home" | "services" | "about" | "booking" | "custom"}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center justify-between bg-gradient-to-r from-primary/5 via-primary/3 to-accent/5 rounded-2xl p-4 sm:p-6 border border-primary/10">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent leading-tight">
            Website Management
          </h2>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Manage your salon's online presence and customize your website.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Button
            variant="outline"
            onClick={() => window.open(`/salon/${salonId}`, "_blank")}
            data-testid="button-preview-website"
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
          
          <Button
            variant={website?.published ? "destructive" : "default"}
            onClick={() => publishMutation.mutate(!website?.published)}
            disabled={publishMutation.isPending}
            data-testid="button-publish-website"
          >
            <Globe className="h-4 w-4 mr-2" />
            {publishMutation.isPending 
              ? "Updating..." 
              : website?.published 
                ? "Unpublish" 
                : "Publish"
            }
          </Button>
        </div>
      </div>

      {/* Status Card */}
      <Card className="bg-gradient-to-br from-muted/30 to-background">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${website?.published ? 'bg-green-100 dark:bg-green-900/30' : 'bg-orange-100 dark:bg-orange-900/30'}`}>
                <Globe className={`h-6 w-6 ${website?.published ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`} />
              </div>
              <div>
                <h3 className="font-semibold">
                  Website Status
                </h3>
                <p className="text-sm text-muted-foreground">
                  Your website is currently {website?.published ? "live" : "offline"}
                </p>
              </div>
            </div>
            <Badge variant={website?.published ? "default" : "secondary"}>
              {website?.published ? "Published" : "Draft"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Website Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Template & Design */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Template & Design
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Current Template</p>
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <span className="capitalize">{website?.templateKey || "modern"}</span>
                    <Badge variant="outline">Active</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Theme Colors</p>
                  <div className="flex gap-2">
                    <div 
                      className="w-8 h-8 rounded-full border"
                      style={{ backgroundColor: website?.theme?.colors?.primary || "#f97316" }}
                    />
                    <div 
                      className="w-8 h-8 rounded-full border"
                      style={{ backgroundColor: website?.theme?.colors?.secondary || "#f3f4f6" }}
                    />
                    <div 
                      className="w-8 h-8 rounded-full border"
                      style={{ backgroundColor: website?.theme?.colors?.accent || "#3b82f6" }}
                    />
                  </div>
                </div>
                <Button 
                  onClick={() => setIsEditing(true)}
                  variant="outline"
                  className="w-full"
                  data-testid="button-edit-design"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Design
                </Button>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="templateKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Template</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {templates.map((template) => (
                              <SelectItem key={template.id} value={template.id}>
                                {template.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="theme.colors.primary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Color</FormLabel>
                        <FormControl>
                          <Input {...field} type="color" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={updateWebsiteMutation.isPending}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {updateWebsiteMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>

        {/* SEO Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              SEO & Meta
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Page Title</p>
                <p className="text-sm text-muted-foreground truncate">
                  {website?.seo?.title || "Add a page title..."}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Description</p>
                <p className="text-sm text-muted-foreground">
                  {website?.seo?.description || "Add a page description..."}
                </p>
              </div>
              <Button variant="outline" className="w-full" disabled>
                <Edit className="h-4 w-4 mr-2" />
                Edit SEO Settings
                <Badge variant="secondary" className="ml-2">Coming Soon</Badge>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Monitor className="h-5 w-5" />
              Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Mobile Friendly</p>
                  <p className="text-xs text-muted-foreground">Responsive design</p>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600">
                  ✓ Optimized
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Load Speed</p>
                  <p className="text-xs text-muted-foreground">Fast loading times</p>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600">
                  ✓ Good
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">SSL Certificate</p>
                  <p className="text-xs text-muted-foreground">Secure HTTPS</p>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600">
                  ✓ Secure
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => window.open(`/salon/${salonId}`, "_blank")}
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview Website
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => {
                setEditingPage("home");
                setCurrentView("visual-editor");
              }}
            >
              <FileEdit className="h-4 w-4 mr-2" />
              Edit Home Page
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => {
                setEditingPage("services");
                setCurrentView("visual-editor");
              }}
            >
              <Layout className="h-4 w-4 mr-2" />
              Edit Services Page
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => {
                setEditingPage("about");
                setCurrentView("visual-editor");
              }}
            >
              <Type className="h-4 w-4 mr-2" />
              Edit About Page
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}