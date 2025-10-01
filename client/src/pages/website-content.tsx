import { useQuery, useMutation } from "@tanstack/react-query";
import { Sidebar } from "@/components/admin/sidebar";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { FileText, Home, Users, Calendar, Save, Eye, Plus, Trash2, GripVertical } from "lucide-react";
import { useParams } from "wouter";
import type { Salon, SalonSite } from "@shared/schema";

const pageContentSchema = z.object({
  heroTitle: z.string().min(1, "Hero title is required"),
  heroSubtitle: z.string().optional(),
  heroDescription: z.string().optional(),
  aboutText: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
  contactAddress: z.string().optional(),
  footerText: z.string().optional(),
  socialLinks: z.object({
    facebook: z.string().optional(),
    instagram: z.string().optional(),
    twitter: z.string().optional(),
  }).optional(),
  testimonials: z.array(z.object({
    id: z.string().optional(),
    customerName: z.string().min(1, "Customer name is required"),
    rating: z.coerce.number().min(1).max(5),
    comment: z.string().min(1, "Review comment is required"),
  })).optional(),
});

type PageContentForm = z.infer<typeof pageContentSchema>;

interface SalonPage {
  id: string;
  slug: string;
  title: string;
  type: string;
  isPublished: boolean;
  sections?: any;
  createdAt: string;
  updatedAt: string;
}

export default function WebsiteContent() {
  const { salonId } = useParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("home");

  const { data: salon, isLoading: salonLoading } = useQuery<Salon>({
    queryKey: ["/api/salons", salonId],
    enabled: !!salonId,
  });

  const { data: pages, isLoading: pagesLoading } = useQuery<SalonPage[]>({
    queryKey: ["/api/admin/salons", salonId, "pages"],
    enabled: !!salonId,
  });

  const { data: websiteConfig, isLoading: configLoading } = useQuery<SalonSite | null>({
    queryKey: ["/api/admin/salons", salonId, "website"],
    enabled: !!salonId,
  });

  const form = useForm<PageContentForm>({
    resolver: zodResolver(pageContentSchema),
    defaultValues: {
      heroTitle: "",
      heroSubtitle: "",
      heroDescription: "",
      aboutText: "",
      contactPhone: "",
      contactEmail: "",
      contactAddress: "",
      footerText: "",
      socialLinks: {
        facebook: "",
        instagram: "",
        twitter: "",
      },
      testimonials: [],
    },
  });

  // Load existing page data into form when available
  useEffect(() => {
    if (pages && pages.length > 0) {
      const homePage = pages.find(p => p.type === 'home' || p.slug === 'home');
      if (homePage && homePage.sections) {
        const sections = homePage.sections as any;
        form.reset({
          heroTitle: sections.hero?.title || "",
          heroSubtitle: sections.hero?.subtitle || "",
          heroDescription: sections.hero?.description || "",
          aboutText: sections.about?.text || "",
          contactPhone: sections.contact?.phone || "",
          contactEmail: sections.contact?.email || "",
          contactAddress: sections.contact?.address || "",
          footerText: sections.footer?.text || "",
          socialLinks: {
            facebook: sections.footer?.socialLinks?.facebook || "",
            instagram: sections.footer?.socialLinks?.instagram || "",
            twitter: sections.footer?.socialLinks?.twitter || "",
          },
          testimonials: sections.testimonials?.items || [],
        });
      }
    }
  }, [pages, form]);

  const updateContentMutation = useMutation({
    mutationFn: async (data: PageContentForm) => {
      return apiRequest(`/api/admin/salons/${salonId}/pages/home`, {
        method: "PUT",
        body: JSON.stringify({
          title: "Home",
          sections: {
            hero: {
              title: data.heroTitle,
              subtitle: data.heroSubtitle,
              description: data.heroDescription,
            },
            about: {
              text: data.aboutText,
            },
            contact: {
              phone: data.contactPhone,
              email: data.contactEmail,
              address: data.contactAddress,
            },
            footer: {
              text: data.footerText,
              socialLinks: data.socialLinks,
            },
            testimonials: {
              items: data.testimonials || [],
            },
          },
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Content updated",
        description: "Your website content has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salons", salonId, "pages"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating content",
        description: error.message || "Failed to update website content",
        variant: "destructive",
      });
    },
  });

  const togglePageMutation = useMutation({
    mutationFn: async ({ pageId, published }: { pageId: string; published: boolean }) => {
      return apiRequest(`/api/admin/salons/${salonId}/pages/${pageId}`, {
        method: "PUT",
        body: JSON.stringify({ isPublished: published }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Page updated",
        description: "Page visibility has been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salons", salonId, "pages"] });
    },
  });

  const onSubmit = (data: PageContentForm) => {
    updateContentMutation.mutate(data);
  };

  if (salonLoading || pagesLoading || configLoading) {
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
                <h1 className="text-2xl font-semibold text-foreground" data-testid="text-website-content-title">
                  Website Content - {salon?.name || 'Loading...'}
                </h1>
                <p className="text-muted-foreground mt-1">Manage your website pages and content</p>
              </div>
              <div className="flex items-center space-x-4">
                <Button variant="outline" asChild data-testid="button-preview-content">
                  <a href={`/site/${salon?.slug || ''}`} target="_blank" rel="noopener noreferrer">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </a>
                </Button>
                <Button 
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={updateContentMutation.isPending}
                  data-testid="button-save-content"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateContentMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Content Management */}
        <main className="flex-1 overflow-y-auto p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="home" data-testid="tab-home-content">
                <Home className="h-4 w-4 mr-2" />
                Home Page
              </TabsTrigger>
              <TabsTrigger value="pages" data-testid="tab-page-management">
                <FileText className="h-4 w-4 mr-2" />
                Pages
              </TabsTrigger>
              <TabsTrigger value="services" data-testid="tab-services-content">
                <Calendar className="h-4 w-4 mr-2" />
                Services
              </TabsTrigger>
              <TabsTrigger value="contact" data-testid="tab-contact-content">
                <Users className="h-4 w-4 mr-2" />
                Contact
              </TabsTrigger>
            </TabsList>

            <TabsContent value="home" className="space-y-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Hero Section</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        The main banner area that visitors see first
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="heroTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hero Title</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Welcome to Our Salon" data-testid="input-hero-title" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="heroSubtitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hero Subtitle</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Experience luxury beauty services" data-testid="input-hero-subtitle" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="heroDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hero Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Describe what makes your salon special..."
                                rows={3}
                                data-testid="input-hero-description"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>About Section</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Tell visitors about your salon and what makes you special
                      </p>
                    </CardHeader>
                    <CardContent>
                      <FormField
                        control={form.control}
                        name="aboutText"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>About Text</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Describe your salon, mission, and what makes you unique..."
                                rows={6}
                                data-testid="input-about-text"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Client Reviews</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Add testimonials from your satisfied clients
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-4">
                        {form.watch("testimonials")?.map((testimonial, index) => (
                          <div key={index} className="p-4 border rounded-lg space-y-3" data-testid={`testimonial-${index}`}>
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium">Review #{index + 1}</h4>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const current = form.getValues("testimonials") || [];
                                  form.setValue("testimonials", current.filter((_, i) => i !== index));
                                }}
                                data-testid={`button-delete-testimonial-${index}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <FormField
                                control={form.control}
                                name={`testimonials.${index}.customerName`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Customer Name</FormLabel>
                                    <FormControl>
                                      <Input {...field} placeholder="Sarah M." data-testid={`input-testimonial-name-${index}`} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <FormField
                                control={form.control}
                                name={`testimonials.${index}.rating`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Rating (1-5)</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        type="number" 
                                        min="1" 
                                        max="5" 
                                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                                        value={field.value}
                                        data-testid={`input-testimonial-rating-${index}`} 
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <FormField
                              control={form.control}
                              name={`testimonials.${index}.comment`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Review Comment</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      {...field} 
                                      placeholder="Share what the customer said about your services..."
                                      rows={3}
                                      data-testid={`input-testimonial-comment-${index}`}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        ))}
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const current = form.getValues("testimonials") || [];
                          form.setValue("testimonials", [
                            ...current,
                            { customerName: "", rating: 5, comment: "" }
                          ]);
                        }}
                        data-testid="button-add-testimonial"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Review
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Contact Information</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        How customers can reach you
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="contactPhone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="(555) 123-4567" data-testid="input-contact-phone" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="contactEmail"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email Address</FormLabel>
                              <FormControl>
                                <Input {...field} type="email" placeholder="info@yoursalon.com" data-testid="input-contact-email" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="contactAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="123 Beauty Street, City, State 12345"
                                rows={2}
                                data-testid="input-contact-address"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Footer & Social Media</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Footer content and social media links
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="footerText"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Footer Text</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Copyright © 2024 Your Salon. All rights reserved."
                                rows={2}
                                data-testid="input-footer-text"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="socialLinks.facebook"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Facebook URL</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="https://facebook.com/yoursalon" data-testid="input-facebook-url" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="socialLinks.instagram"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Instagram URL</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="https://instagram.com/yoursalon" data-testid="input-instagram-url" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="socialLinks.twitter"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Twitter URL</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="https://twitter.com/yoursalon" data-testid="input-twitter-url" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </form>
              </Form>
            </TabsContent>

            <TabsContent value="pages" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Page Management</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Enable or disable specific pages on your website
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {pages?.map((page) => (
                      <div key={page.id} className="flex items-center justify-between p-4 border rounded-lg" data-testid={`page-${page.slug}`}>
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                            {page.type === 'home' && <Home className="h-5 w-5" />}
                            {page.type === 'services' && <Calendar className="h-5 w-5" />}
                            {page.type === 'about' && <Users className="h-5 w-5" />}
                            {page.type === 'booking' && <Calendar className="h-5 w-5" />}
                            {page.type === 'custom' && <FileText className="h-5 w-5" />}
                          </div>
                          <div>
                            <h3 className="font-medium">{page.title}</h3>
                            <p className="text-sm text-muted-foreground">/{page.slug}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <Badge variant={page.isPublished ? "default" : "secondary"}>
                            {page.isPublished ? "Published" : "Draft"}
                          </Badge>
                          <Switch
                            checked={page.isPublished}
                            onCheckedChange={(checked) => 
                              togglePageMutation.mutate({ pageId: page.id, published: checked })
                            }
                            data-testid={`switch-page-${page.slug}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-6 border-t">
                    <Button variant="outline" data-testid="button-add-custom-page">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Custom Page
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="services" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Services Showcase</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Configure how your services are displayed on the website
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Services Management</h3>
                    <p className="text-muted-foreground mb-4">
                      Service content is automatically synced from your salon's service catalog
                    </p>
                    <Button variant="outline" data-testid="button-manage-services">
                      Manage Services in Salon Dashboard
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contact" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Contact Page</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Configure your contact page content and booking integration
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Contact Configuration</h3>
                    <p className="text-muted-foreground mb-4">
                      Contact information is managed in the Home Page content above
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Booking functionality is automatically integrated when enabled
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}