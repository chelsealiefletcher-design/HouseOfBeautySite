import { useQuery, useMutation } from "@tanstack/react-query";
import { Sidebar } from "@/components/admin/sidebar";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Settings, Palette, Globe, Search, Share2, Save, Eye } from "lucide-react";
import { useParams } from "wouter";
import { useEffect } from "react";
import type { Salon, SalonSite, SeoData, ThemeData } from "@shared/schema";

const websiteSettingsSchema = z.object({
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  published: z.boolean(),
  templateKey: z.string(),
  seoTitle: z.string().max(60, "SEO title should be under 60 characters"),
  seoDescription: z.string().max(160, "SEO description should be under 160 characters"),
  seoKeywords: z.string().optional(),
  socialTitle: z.string().optional(),
  socialDescription: z.string().optional(),
  primaryColor: z.string(),
  secondaryColor: z.string(),
  accentColor: z.string(),
});

type WebsiteSettingsForm = z.infer<typeof websiteSettingsSchema>;

export default function WebsiteSettings() {
  const { salonId } = useParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basic");

  const { data: salon, isLoading: salonLoading } = useQuery<Salon>({
    queryKey: ["/api/salons", salonId],
    enabled: !!salonId,
  });

  const { data: websiteConfig, isLoading: configLoading } = useQuery<SalonSite | null>({
    queryKey: ["/api/admin/salons", salonId, "website"],
    enabled: !!salonId,
  });

  const form = useForm<WebsiteSettingsForm>({
    resolver: zodResolver(websiteSettingsSchema),
    defaultValues: {
      slug: salon?.slug || "",
      published: websiteConfig?.published || false,
      templateKey: websiteConfig?.templateKey || "default",
      seoTitle: (websiteConfig?.seo as any)?.title || "",
      seoDescription: (websiteConfig?.seo as any)?.description || "",
      seoKeywords: (websiteConfig?.seo as any)?.keywords || "",
      socialTitle: (websiteConfig?.seo as any)?.ogTitle || "",
      socialDescription: (websiteConfig?.seo as any)?.ogDescription || "",
      primaryColor: (websiteConfig?.theme as any)?.primaryColor || "#3B82F6",
      secondaryColor: (websiteConfig?.theme as any)?.secondaryColor || "#1E293B",
      accentColor: (websiteConfig?.theme as any)?.accentColor || "#F59E0B",
    },
  });

  // Update form defaults when data loads
  useEffect(() => {
    if (salon && websiteConfig !== undefined) {
      form.reset({
        slug: salon.slug || "",
        published: websiteConfig?.published || false,
        templateKey: websiteConfig?.templateKey || "default",
        seoTitle: (websiteConfig?.seo as SeoData)?.title || "",
        seoDescription: (websiteConfig?.seo as SeoData)?.description || "",
        seoKeywords: (websiteConfig?.seo as SeoData)?.keywords || "",
        socialTitle: (websiteConfig?.seo as SeoData)?.ogTitle || "",
        socialDescription: (websiteConfig?.seo as SeoData)?.ogDescription || "",
        primaryColor: (websiteConfig?.theme as ThemeData)?.primaryColor || "#3B82F6",
        secondaryColor: (websiteConfig?.theme as ThemeData)?.secondaryColor || "#1E293B",
        accentColor: (websiteConfig?.theme as ThemeData)?.accentColor || "#F59E0B",
      });
    }
  }, [salon, websiteConfig, form]);

  const updateWebsiteMutation = useMutation({
    mutationFn: async (data: WebsiteSettingsForm) => {
      return apiRequest(`/api/admin/salons/${salonId}/website`, {
        method: "PUT",
        body: JSON.stringify({
          slug: data.slug,
          published: data.published,
          templateKey: data.templateKey,
          seo: {
            title: data.seoTitle,
            description: data.seoDescription,
            keywords: data.seoKeywords,
            ogTitle: data.socialTitle,
            ogDescription: data.socialDescription,
          },
          theme: {
            primaryColor: data.primaryColor,
            secondaryColor: data.secondaryColor,
            accentColor: data.accentColor,
          },
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Website settings updated",
        description: "Your website configuration has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salons", salonId, "website"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating settings",
        description: error.message || "Failed to update website settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WebsiteSettingsForm) => {
    updateWebsiteMutation.mutate(data);
  };

  if (salonLoading || configLoading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar onAddSalon={() => {}} />
        <div className="flex-1 lg:ml-64 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar onAddSalon={() => {}} />
      
      <div className="flex-1 lg:ml-64">
        {/* Top Header Bar */}
        <header className="bg-card border-b border-border">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-foreground" data-testid="text-website-settings-title">
                  Website Settings - {salon?.name}
                </h1>
                <p className="text-muted-foreground mt-1">Configure your salon's website appearance and SEO</p>
              </div>
              <div className="flex items-center space-x-4">
                <Button variant="outline" asChild data-testid="button-preview-website">
                  <a href={`/site/${salon?.slug}`} target="_blank" rel="noopener noreferrer">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </a>
                </Button>
                <Button 
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={updateWebsiteMutation.isPending}
                  data-testid="button-save-settings"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateWebsiteMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Settings Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="basic" data-testid="tab-basic-settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Basic
                  </TabsTrigger>
                  <TabsTrigger value="design" data-testid="tab-design-settings">
                    <Palette className="h-4 w-4 mr-2" />
                    Design
                  </TabsTrigger>
                  <TabsTrigger value="seo" data-testid="tab-seo-settings">
                    <Search className="h-4 w-4 mr-2" />
                    SEO
                  </TabsTrigger>
                  <TabsTrigger value="social" data-testid="tab-social-settings">
                    <Share2 className="h-4 w-4 mr-2" />
                    Social
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Basic Settings</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Configure basic website settings and publishing status
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="slug"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Website URL</FormLabel>
                              <FormControl>
                                <div className="flex">
                                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                                    /site/
                                  </span>
                                  <Input {...field} className="rounded-l-none" data-testid="input-website-slug" />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="templateKey"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Template</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-template">
                                    <SelectValue placeholder="Select a template" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="default">Default Template</SelectItem>
                                  <SelectItem value="minimal">Minimal Template</SelectItem>
                                  <SelectItem value="gallery">Gallery Template</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="published"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Publish Website</FormLabel>
                              <p className="text-sm text-muted-foreground">
                                Make your website visible to the public
                              </p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-publish-website"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="design" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Color Theme</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Customize your website's color scheme
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormField
                          control={form.control}
                          name="primaryColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Primary Color</FormLabel>
                              <FormControl>
                                <div className="flex space-x-2">
                                  <Input
                                    type="color"
                                    {...field}
                                    className="w-16 h-10 p-1 border rounded"
                                    data-testid="input-primary-color"
                                  />
                                  <Input {...field} className="flex-1" placeholder="#3B82F6" />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="secondaryColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Secondary Color</FormLabel>
                              <FormControl>
                                <div className="flex space-x-2">
                                  <Input
                                    type="color"
                                    {...field}
                                    className="w-16 h-10 p-1 border rounded"
                                    data-testid="input-secondary-color"
                                  />
                                  <Input {...field} className="flex-1" placeholder="#1E293B" />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="accentColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Accent Color</FormLabel>
                              <FormControl>
                                <div className="flex space-x-2">
                                  <Input
                                    type="color"
                                    {...field}
                                    className="w-16 h-10 p-1 border rounded"
                                    data-testid="input-accent-color"
                                  />
                                  <Input {...field} className="flex-1" placeholder="#F59E0B" />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="seo" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>SEO Settings</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Optimize your website for search engines
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <FormField
                        control={form.control}
                        name="seoTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SEO Title</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Your Salon Name - Premium Beauty Services" data-testid="input-seo-title" />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              {field.value?.length || 0}/60 characters
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="seoDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SEO Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Describe your salon and services for search engines..."
                                rows={3}
                                data-testid="input-seo-description"
                              />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              {field.value?.length || 0}/160 characters
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="seoKeywords"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Keywords</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="beauty salon, hair styling, spa services" data-testid="input-seo-keywords" />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              Separate keywords with commas
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="social" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Social Media Settings</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Configure how your website appears when shared on social media
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <FormField
                        control={form.control}
                        name="socialTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Social Media Title</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Custom title for social sharing" data-testid="input-social-title" />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              Leave blank to use SEO title
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="socialDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Social Media Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Custom description for social sharing..."
                                rows={2}
                                data-testid="input-social-description"
                              />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              Leave blank to use SEO description
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </form>
          </Form>
        </main>
      </div>
    </div>
  );
}