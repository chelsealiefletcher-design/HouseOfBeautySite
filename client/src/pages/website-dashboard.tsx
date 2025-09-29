import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Globe, Eye, Edit, Settings, BarChart3, Users, Calendar, ExternalLink, Palette, FileText, Clock } from "lucide-react";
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
          <TabsContent value="overview" className="space-y-8">
            {/* Salon-Specific Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card data-testid="card-website-visits" className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/10 border-blue-200 dark:border-blue-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">Website Visits</CardTitle>
                  <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">1,247</div>
                  <p className="text-xs text-blue-600 dark:text-blue-400">
                    +12% from last month
                  </p>
                </CardContent>
              </Card>
              
              <Card data-testid="card-online-bookings" className="bg-gradient-to-br from-green-50 to-emerald-100/50 dark:from-green-900/20 dark:to-emerald-800/10 border-green-200 dark:border-green-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Online Bookings</CardTitle>
                  <Calendar className="h-4 w-4 text-green-600 dark:text-green-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-900 dark:text-green-100">89</div>
                  <p className="text-xs text-green-600 dark:text-green-400">
                    This month
                  </p>
                </CardContent>
              </Card>
              
              <Card data-testid="card-conversion-rate" className="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/20 dark:to-purple-800/10 border-purple-200 dark:border-purple-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">Conversion Rate</CardTitle>
                  <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">7.1%</div>
                  <p className="text-xs text-purple-600 dark:text-purple-400">
                    Visitors to bookings
                  </p>
                </CardContent>
              </Card>
              
              <Card data-testid="card-website-status" className="bg-gradient-to-br from-orange-50 to-amber-100/50 dark:from-orange-900/20 dark:to-amber-800/10 border-orange-200 dark:border-orange-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">Website Status</CardTitle>
                  <Globe className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-lg font-bold text-orange-900 dark:text-orange-100">Live</span>
                  </div>
                  <p className="text-xs text-orange-600 dark:text-orange-400">
                    Published & active
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card className="bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Manage your salon website efficiently
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Button className="h-auto p-4 flex flex-col items-center gap-2 bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800" onClick={() => setActiveTab("editor")}>
                    <Edit className="h-6 w-6" />
                    <span className="font-medium">Edit Pages</span>
                  </Button>
                  <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-purple-50 dark:hover:bg-purple-900/20" asChild>
                    <a href={`/site/${user?.salonId ? 'luxe-beauty-studio' : 'preview'}`} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-6 w-6" />
                      <span className="font-medium">View Live Site</span>
                    </a>
                  </Button>
                  <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-green-50 dark:hover:bg-green-900/20" onClick={() => setActiveTab("settings")}>
                    <Settings className="h-6 w-6" />
                    <span className="font-medium">Settings</span>
                  </Button>
                  <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-orange-50 dark:hover:bg-orange-900/20" onClick={() => setActiveTab("analytics")}>
                    <BarChart3 className="h-6 w-6" />
                    <span className="font-medium">Analytics</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Latest updates and changes to your website
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Website sections updated</p>
                      <p className="text-xs text-muted-foreground">2 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">New booking received</p>
                      <p className="text-xs text-muted-foreground">4 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Services section modified</p>
                      <p className="text-xs text-muted-foreground">1 day ago</p>
                    </div>
                  </div>
                </div>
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Visitor Analytics */}
              <Card className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-gray-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                    <Users className="h-5 w-5" />
                    Visitor Analytics
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Track how visitors interact with your website
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-blue-600">1,247</div>
                      <div className="text-sm text-muted-foreground">Total Visits</div>
                      <div className="text-xs text-green-600 mt-1">↗ +12%</div>
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-purple-600">3:42</div>
                      <div className="text-sm text-muted-foreground">Avg. Duration</div>
                      <div className="text-xs text-green-600 mt-1">↗ +5%</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Services Page</span>
                      <span className="font-medium">45%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{width: '45%'}}></div>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>About Page</span>
                      <span className="font-medium">25%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full" style={{width: '25%'}}></div>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Booking Page</span>
                      <span className="font-medium">30%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div className="bg-green-600 h-2 rounded-full" style={{width: '30%'}}></div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Booking Analytics */}
              <Card className="bg-gradient-to-br from-green-50 to-white dark:from-green-900/10 dark:to-gray-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
                    <Calendar className="h-5 w-5" />
                    Booking Performance
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Monitor your online booking success
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-green-600">89</div>
                      <div className="text-sm text-muted-foreground">This Month</div>
                      <div className="text-xs text-green-600 mt-1">↗ +8%</div>
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-orange-600">7.1%</div>
                      <div className="text-sm text-muted-foreground">Conversion</div>
                      <div className="text-xs text-green-600 mt-1">↗ +2%</div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-medium text-sm">Popular Services</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Hair Cut & Style</span>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">32 bookings</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Color Treatment</span>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">24 bookings</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Facial Treatment</span>
                        <Badge variant="secondary" className="bg-purple-100 text-purple-800">18 bookings</Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Performance Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Performance Insights
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Tips to improve your website performance
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="font-medium text-green-700 dark:text-green-300">Excellent</span>
                    </div>
                    <p className="text-sm text-green-600 dark:text-green-400">Your website loads quickly and provides a great user experience.</p>
                  </div>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="font-medium text-blue-700 dark:text-blue-300">Good</span>
                    </div>
                    <p className="text-sm text-blue-600 dark:text-blue-400">Consider adding more customer testimonials to build trust.</p>
                  </div>
                  <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="font-medium text-orange-700 dark:text-orange-300">Opportunity</span>
                    </div>
                    <p className="text-sm text-orange-600 dark:text-orange-400">Add more high-quality images to showcase your work.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}