import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Globe,
  ExternalLink,
  FileText,
  MessageSquareQuote,
  Sparkles,
  Settings,
  BarChart3,
  Trash2,
  Plus
} from "lucide-react";

interface SalonSite {
  id: string;
  salonId: string;
  templateKey: string;
  published: boolean;
  updatedAt: string;
}

interface Salon {
  id: string;
  name: string;
  slug: string;
}

interface SalonPage {
  id: string;
  salonId: string;
  slug: string;
  type: string;
  title: string;
  sections: any;
}

const pageContentSchema = z.object({
  heroTitle: z.string().min(1, "Title is required"),
  heroSubtitle: z.string().optional(),
  heroDescription: z.string().optional(),
  aboutText: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
  contactAddress: z.string().optional(),
  testimonials: z.array(z.object({
    id: z.string().optional(),
    customerName: z.string().min(1, "Customer name is required"),
    rating: z.coerce.number().min(1).max(5),
    comment: z.string().min(1, "Review comment is required"),
  })).optional(),
});

type PageContentForm = z.infer<typeof pageContentSchema>;

export function WebsiteManagement({ salonId }: { salonId: string }) {
  const [activeTab, setActiveTab] = useState("content");
  const { toast } = useToast();

  const { data: website, isLoading: websiteLoading } = useQuery<SalonSite>({
    queryKey: [`/api/salons/${salonId}/website`],
    enabled: !!salonId,
  });

  const { data: salon, isLoading: salonLoading } = useQuery<Salon>({
    queryKey: [`/api/salons`, salonId],
    enabled: !!salonId,
  });

  const { data: pages, isLoading: pagesLoading } = useQuery<SalonPage[]>({
    queryKey: ["/api/admin/salons", salonId, "pages"],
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
            testimonials: {
              items: data.testimonials,
            },
          },
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Content Updated",
        description: "Your website content has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salons", salonId, "pages"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update content",
        variant: "destructive",
      });
    },
  });

  const isLoading = websiteLoading || salonLoading || pagesLoading;
  const isPublished = website?.published ?? false;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-muted rounded w-1/3" />
          <div className="h-20 bg-muted rounded" />
          <div className="h-40 bg-muted rounded" />
        </div>
      </div>
    );
  }

  const onSubmit = (data: PageContentForm) => {
    updateContentMutation.mutate(data);
  };

  const addTestimonial = () => {
    const currentTestimonials = form.getValues("testimonials") || [];
    form.setValue("testimonials", [
      ...currentTestimonials,
      {
        id: `new-${Date.now()}`,
        customerName: "",
        rating: 5,
        comment: "",
      },
    ]);
  };

  const removeTestimonial = (index: number) => {
    const currentTestimonials = form.getValues("testimonials") || [];
    form.setValue(
      "testimonials",
      currentTestimonials.filter((_, i) => i !== index)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground" data-testid="text-website-management-title">
            Website Management
          </h2>
          <p className="text-muted-foreground mt-2">Manage your salon's website content and settings</p>
        </div>
        {isPublished && salon?.slug && (
          <Button 
            variant="outline" 
            size="lg"
            asChild
            data-testid="link-view-live-site"
          >
            <a href={`/site/${salon.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              View Live Site
            </a>
          </Button>
        )}
      </div>

      {/* Website Status */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-lg ${isPublished ? 'bg-green-500/10' : 'bg-muted'}`}>
                <Globe className={`h-6 w-6 ${isPublished ? 'text-green-600' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <h3 className="font-semibold text-lg">
                  {isPublished ? 'Your Website is Live' : 'Website Not Published'}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isPublished && salon?.slug
                    ? `Accessible at /site/${salon.slug}`
                    : 'Configure and publish your website to make it live'}
                </p>
              </div>
            </div>
            <Badge 
              variant={isPublished ? "default" : "secondary"} 
              className={isPublished ? "bg-green-500" : ""}
            >
              {isPublished && <div className="w-2 h-2 bg-white rounded-full mr-2" />}
              {isPublished ? 'Published' : 'Draft'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="content" data-testid="tab-content">
            <FileText className="h-4 w-4 mr-2" />
            Content
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-analytics">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="space-y-6 mt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Hero Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    Hero Section
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Main headline and introduction for your website
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="heroTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Your Salon Name" data-testid="input-hero-title" />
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
                        <FormLabel>Subtitle</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Your tagline" data-testid="input-hero-subtitle" />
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
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Brief description of your salon" 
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

              {/* Testimonials */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <MessageSquareQuote className="h-5 w-5" />
                        Client Reviews
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Showcase testimonials from happy clients
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addTestimonial}
                      data-testid="button-add-testimonial"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Review
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {form.watch("testimonials")?.map((testimonial, index) => (
                    <div key={testimonial.id || index} className="p-4 border rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Review {index + 1}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTestimonial(index)}
                          data-testid={`button-remove-testimonial-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <FormField
                        control={form.control}
                        name={`testimonials.${index}.customerName`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Customer Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="John Doe" data-testid={`input-customer-name-${index}`} />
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
                                placeholder="5"
                                data-testid={`input-rating-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`testimonials.${index}.comment`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Review Comment</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Share their experience..." 
                                rows={3}
                                data-testid={`input-comment-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  ))}

                  {(!form.watch("testimonials") || form.watch("testimonials")?.length === 0) && (
                    <div className="text-center py-8 text-muted-foreground">
                      No reviews added yet. Click "Add Review" to add your first testimonial.
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button type="submit" size="lg" disabled={updateContentMutation.isPending} data-testid="button-save-content">
                {updateContentMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </Form>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Website Settings</CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure SEO, design, and publishing options
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Settings management coming soon...
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Analytics & Performance
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Track your website's performance and visitor metrics
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-3">
                    Connect Google Analytics to track visitor behavior, traffic sources, and conversions.
                  </p>
                  <Button variant="outline" asChild data-testid="button-analytics-setup">
                    <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer">
                      Setup Google Analytics
                      <ExternalLink className="h-4 w-4 ml-2" />
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
