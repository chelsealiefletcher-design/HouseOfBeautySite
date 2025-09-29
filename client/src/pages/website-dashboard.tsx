import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Globe, Eye, Edit, Settings, BarChart3, Users, Calendar, ExternalLink, Palette, FileText } from "lucide-react";
import { Link } from "wouter";
import { VisualPageEditor } from "@/components/website/VisualPageEditor";
import { useAuth } from "@/hooks/useAuth";

interface WebsiteStats {
  totalVisits: number;
  monthlyBookings: number;
  publishedPages: number;
  lastUpdated: string;
}

interface SalonWithWebsite {
  id: string;
  name: string;
  slug: string;
  website?: {
    published: boolean;
    templateKey: string;
    lastUpdated: string;
  };
  stats?: WebsiteStats;
}

export default function WebsiteDashboard() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const { user } = useAuth();

  const { data: salons, isLoading: salonsLoading } = useQuery<SalonWithWebsite[]>({
    queryKey: ["/api/admin/salons/websites"],
  });

  interface OverviewStats {
    totalWebsites: number;
    publishedWebsites: number;
    monthlyVisits: number;
    visitGrowth: number;
    onlineBookings: number;
    avgPerformance: number;
  }

  const { data: overviewStats, isLoading: statsLoading } = useQuery<OverviewStats>({
    queryKey: ["/api/admin/website/overview-stats"],
  });

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-website-dashboard-title">
              Website Management
            </h1>
            <p className="text-muted-foreground mt-1">Manage your salon website and monitor performance</p>
          </div>
        </div>

        {/* Tabbed Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:w-auto">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="editor" className="flex items-center gap-2">
              <Edit className="h-4 w-4" />
              <span className="hidden sm:inline">Page Editor</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-6">
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card data-testid="card-total-websites">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Websites</CardTitle>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overviewStats?.totalWebsites || 0}</div>
                <p className="text-xs text-muted-foreground">
                  {overviewStats?.publishedWebsites || 0} published
                </p>
              </CardContent>
            </Card>
            
            <Card data-testid="card-total-visits">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Visits</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overviewStats?.monthlyVisits || 0}</div>
                <p className="text-xs text-muted-foreground">
                  +{overviewStats?.visitGrowth || 0}% from last month
                </p>
              </CardContent>
            </Card>
            
            <Card data-testid="card-online-bookings">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Online Bookings</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overviewStats?.onlineBookings || 0}</div>
                <p className="text-xs text-muted-foreground">
                  This month
                </p>
              </CardContent>
            </Card>
            
            <Card data-testid="card-avg-performance">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Performance</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overviewStats?.avgPerformance || 85}%</div>
                <p className="text-xs text-muted-foreground">
                  Across all websites
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Salon Websites List */}
          <Card>
            <CardHeader>
              <CardTitle>Salon Websites</CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage and monitor all salon websites from this dashboard
              </p>
            </CardHeader>
            <CardContent>
              {salonsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <div className="w-12 h-12 bg-muted rounded-lg animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                        <div className="h-3 bg-muted rounded w-2/3 animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {salons?.map((salon) => (
                    <div key={salon.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors" data-testid={`salon-website-${salon.id}`}>
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary to-chart-1 rounded-lg flex items-center justify-center">
                          <span className="text-primary-foreground font-semibold text-sm">
                            {salon.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">{salon.name}</h3>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <span>/{salon.slug}</span>
                            {salon.website?.published ? (
                              <Badge variant="default" className="text-xs">Published</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">Draft</Badge>
                            )}
                            <span>•</span>
                            <span className="capitalize">{salon.website?.templateKey || 'default'} template</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {salon.website?.published && (
                          <Button variant="ghost" size="sm" asChild data-testid={`button-visit-${salon.id}`}>
                            <a href={`/site/${salon.slug}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4 mr-1" />
                              Visit
                            </a>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" asChild data-testid={`button-preview-${salon.id}`}>
                          <Link href={`/admin/website/${salon.id}/preview`}>
                            <Eye className="h-4 w-4 mr-1" />
                            Preview
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" asChild data-testid={`button-edit-${salon.id}`}>
                          <Link href={`/admin/website/${salon.id}/settings`}>
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                  
                  {salons?.length === 0 && (
                    <div className="text-center py-12">
                      <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-foreground mb-2">No websites found</h3>
                      <p className="text-muted-foreground mb-4">
                        Create your first salon to start building websites
                      </p>
                      <Button onClick={() => setShowOnboarding(true)} data-testid="button-create-first-salon">
                        Create First Salon
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          </TabsContent>

          <TabsContent value="editor" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Edit className="h-5 w-5" />
                  Visual Page Editor
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Customize your salon website pages with drag-and-drop sections
                </p>
              </CardHeader>
              <CardContent className="p-0">
                {user?.salonId && (
                  <VisualPageEditor salonId={user.salonId} pageSlug="home" pageType="home" />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Website Settings
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Configure your website appearance, SEO, and publishing settings
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <Palette className="h-8 w-8 text-primary" />
                        <div>
                          <h3 className="font-semibold">Design & Branding</h3>
                          <p className="text-sm text-muted-foreground">Colors, fonts, and styling</p>
                        </div>
                      </div>
                    </Card>
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <Globe className="h-8 w-8 text-primary" />
                        <div>
                          <h3 className="font-semibold">SEO & Publishing</h3>
                          <p className="text-sm text-muted-foreground">Search optimization and domain</p>
                        </div>
                      </div>
                    </Card>
                  </div>
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Website settings panel coming soon. Use the Page Editor tab to customize your content.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Website Analytics
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Track your website performance and visitor engagement
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4 border">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">1,247</div>
                      <div className="text-sm text-muted-foreground">Total Visits</div>
                      <div className="text-xs text-green-600 mt-1">+12% this month</div>
                    </div>
                  </Card>
                  <Card className="p-4 border">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">89</div>
                      <div className="text-sm text-muted-foreground">Online Bookings</div>
                      <div className="text-xs text-green-600 mt-1">+8% this month</div>
                    </div>
                  </Card>
                </div>
                <p className="text-sm text-muted-foreground text-center py-8">
                  Detailed analytics coming soon. Connect Google Analytics for advanced tracking.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}