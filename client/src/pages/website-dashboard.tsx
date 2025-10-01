import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Globe, 
  ExternalLink, 
  FileText, 
  MessageSquareQuote,
  Sparkles,
  Settings,
  BarChart3
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface SalonWithWebsite {
  id: string;
  name: string;
  slug: string;
  website?: {
    published: boolean;
    templateKey: string;
    lastUpdated: string;
  };
}

export default function WebsiteDashboard() {
  const { user } = useAuth();

  const { data: salons, isLoading: salonsLoading } = useQuery<SalonWithWebsite[]>({
    queryKey: ["/api/admin/salons/websites"],
  });

  // Get current user's salon
  const currentSalon = salons?.find(s => s.id === user?.salonId) || salons?.[0];
  const isPublished = currentSalon?.website?.published ?? false;

  if (salonsLoading) {
    return (
      <AppShell>
        <div className="min-h-screen bg-background">
          <div className="p-6 space-y-6">
            <div className="animate-pulse space-y-4">
              <div className="h-10 bg-muted rounded w-1/3" />
              <div className="h-20 bg-muted rounded" />
              <div className="h-40 bg-muted rounded" />
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="min-h-screen bg-background">
        <div className="p-6 space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-foreground" data-testid="text-website-dashboard-title">
                Website Management
              </h1>
              <p className="text-muted-foreground mt-2">Manage your salon's website content and settings</p>
            </div>
            {isPublished && currentSalon?.slug && (
              <Button 
                variant="outline" 
                size="lg"
                asChild
                data-testid="link-view-live-site"
              >
                <a href={`/site/${currentSalon.slug}`} target="_blank" rel="noopener noreferrer">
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
                      {isPublished && currentSalon?.slug
                        ? `Accessible at /site/${currentSalon.slug}`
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

          {/* Content Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Website Content
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Edit your website content including hero section, reviews, and contact information
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-auto p-6 flex flex-col items-start gap-2 hover:bg-primary/5" 
                  asChild
                  data-testid="button-edit-hero"
                >
                  <Link href={`/admin/website/content`}>
                    <Sparkles className="h-6 w-6 text-primary mb-2" />
                    <div className="text-left">
                      <div className="font-semibold">Hero Section</div>
                      <div className="text-sm text-muted-foreground">Edit title, subtitle, and description</div>
                    </div>
                  </Link>
                </Button>

                <Button 
                  variant="outline" 
                  className="h-auto p-6 flex flex-col items-start gap-2 hover:bg-primary/5" 
                  asChild
                  data-testid="button-edit-reviews"
                >
                  <Link href={`/admin/website/content`}>
                    <MessageSquareQuote className="h-6 w-6 text-primary mb-2" />
                    <div className="text-left">
                      <div className="font-semibold">Client Reviews</div>
                      <div className="text-sm text-muted-foreground">Add and manage testimonials</div>
                    </div>
                  </Link>
                </Button>

                <Button 
                  variant="outline" 
                  className="h-auto p-6 flex flex-col items-start gap-2 hover:bg-primary/5" 
                  asChild
                  data-testid="button-edit-contact"
                >
                  <Link href={`/admin/website/content`}>
                    <Globe className="h-6 w-6 text-primary mb-2" />
                    <div className="text-left">
                      <div className="font-semibold">Contact & About</div>
                      <div className="text-sm text-muted-foreground">Update contact information and about text</div>
                    </div>
                  </Link>
                </Button>

                <Button 
                  variant="outline" 
                  className="h-auto p-6 flex flex-col items-start gap-2 hover:bg-primary/5" 
                  asChild
                  data-testid="button-edit-settings"
                >
                  <Link href={`/admin/website/settings`}>
                    <Settings className="h-6 w-6 text-primary mb-2" />
                    <div className="text-left">
                      <div className="font-semibold">Website Settings</div>
                      <div className="text-sm text-muted-foreground">SEO, design colors, and template</div>
                    </div>
                  </Link>
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t">
                <Button asChild size="lg" data-testid="button-manage-content">
                  <Link href={`/admin/website/content`}>
                    <FileText className="h-4 w-4 mr-2" />
                    Manage All Content
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Analytics */}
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
                    <Link href="/admin/website/analytics">
                      Setup Analytics
                      <ExternalLink className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Help & Resources */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5" />
                  <span>Keep your hero section concise and impactful to capture visitor attention</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5" />
                  <span>Add client reviews to build trust and showcase your excellent service</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5" />
                  <span>Ensure your contact information is always up to date</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5" />
                  <span>Preview your changes before saving to see how they'll look to visitors</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
