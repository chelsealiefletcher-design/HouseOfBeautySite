import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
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

  // Get current user's salon
  const currentSalon = salons?.find(s => s.id === user?.salonId) || salons?.[0];

  return (
    <AppShell>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
        <div className="p-4 sm:p-6 lg:p-8 space-y-8">
          {/* Enhanced Page Header */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-3xl" />
            <div className="relative bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 rounded-3xl p-6 sm:p-8 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl text-white shadow-lg">
                      <Globe className="h-6 w-6" />
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent" data-testid="text-website-dashboard-title">
                      Website Management
                    </h1>
                  </div>
                  <p className="text-lg text-muted-foreground">Manage your salon website and monitor performance</p>
                  <div className="flex items-center gap-4 pt-2">
                    <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      <span className="font-medium">Website Live</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {currentSalon?.website?.lastUpdated ? 
                        `Last updated ${new Date(currentSalon.website.lastUpdated).toLocaleDateString()}` : 
                        'Last updated recently'
                      }
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    size="lg"
                    className="bg-white/50 hover:bg-white/80 dark:bg-gray-800/50 dark:hover:bg-gray-800/80 backdrop-blur-sm border-white/20 dark:border-gray-700/50 shadow-lg transition-all duration-300 hover:scale-105"
                    asChild
                  >
                    <a href={`/site/${currentSalon?.slug || 'preview'}`} target="_blank" rel="noopener noreferrer" data-testid="link-view-live-site-header">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Live Site
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Tabbed Interface */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 rounded-2xl p-2 shadow-xl">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-transparent gap-2 h-auto p-0">
                <TabsTrigger 
                  value="overview" 
                  className="flex items-center gap-2 px-4 py-3 rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105"
                  data-testid="tab-overview"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span className="hidden sm:inline font-medium">Overview</span>
                  <span className="sm:hidden text-xs">Stats</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="editor" 
                  className="flex items-center gap-2 px-4 py-3 rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105"
                  data-testid="tab-editor"
                >
                  <Edit className="h-4 w-4" />
                  <span className="hidden sm:inline font-medium">Page Editor</span>
                  <span className="sm:hidden text-xs">Edit</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="settings" 
                  className="flex items-center gap-2 px-4 py-3 rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-red-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105"
                  data-testid="tab-settings"
                >
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline font-medium">Settings</span>
                  <span className="sm:hidden text-xs">Config</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="analytics" 
                  className="flex items-center gap-2 px-4 py-3 rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105"
                  data-testid="tab-analytics"
                >
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline font-medium">Analytics</span>
                  <span className="sm:hidden text-xs">Data</span>
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="overview" className="space-y-8 mt-8">
              {/* Enhanced Salon-Specific Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card data-testid="card-website-visits" className="group relative overflow-hidden bg-gradient-to-br from-blue-50/80 to-blue-100/40 dark:from-blue-900/30 dark:to-blue-800/20 border border-blue-200/50 dark:border-blue-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-semibold text-blue-700 dark:text-blue-300 tracking-wide">Website Visits</CardTitle>
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <Eye className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {statsLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-10 w-24" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    ) : (
                      <>
                        <div className="text-4xl font-bold text-blue-900 dark:text-blue-100 tracking-tight" data-testid="text-visits-count">
                          {overviewStats?.monthlyVisits?.toLocaleString() || '0'}
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                            ↗ +{overviewStats?.visitGrowth || 0}%
                          </div>
                          <span className="text-xs text-blue-600/70 dark:text-blue-400/70">from last month</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
                
                <Card data-testid="card-online-bookings" className="group relative overflow-hidden bg-gradient-to-br from-green-50/80 to-emerald-100/40 dark:from-green-900/30 dark:to-emerald-800/20 border border-green-200/50 dark:border-green-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-semibold text-green-700 dark:text-green-300 tracking-wide">Online Bookings</CardTitle>
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <Calendar className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {statsLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-10 w-16" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    ) : (
                      <>
                        <div className="text-4xl font-bold text-green-900 dark:text-green-100 tracking-tight" data-testid="text-bookings-count">
                          {overviewStats?.onlineBookings || 0}
                        </div>
                        <div className="text-xs text-green-600/70 dark:text-green-400/70 font-medium">This month</div>
                      </>
                    )}
                  </CardContent>
                </Card>
                
                <Card data-testid="card-conversion-rate" className="group relative overflow-hidden bg-gradient-to-br from-purple-50/80 to-purple-100/40 dark:from-purple-900/30 dark:to-purple-800/20 border border-purple-200/50 dark:border-purple-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-semibold text-purple-700 dark:text-purple-300 tracking-wide">Conversion Rate</CardTitle>
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <BarChart3 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {statsLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-10 w-20" />
                        <Skeleton className="h-4 w-28" />
                      </div>
                    ) : (
                      <>
                        <div className="text-4xl font-bold text-purple-900 dark:text-purple-100 tracking-tight" data-testid="text-conversion-rate">
                          {overviewStats?.avgPerformance ? `${overviewStats.avgPerformance.toFixed(1)}%` : '0%'}
                        </div>
                        <div className="text-xs text-purple-600/70 dark:text-purple-400/70 font-medium">Visitors to bookings</div>
                      </>
                    )}
                  </CardContent>
                </Card>
                
                <Card data-testid="card-website-status" className="group relative overflow-hidden bg-gradient-to-br from-orange-50/80 to-amber-100/40 dark:from-orange-900/30 dark:to-amber-800/20 border border-orange-200/50 dark:border-orange-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-semibold text-orange-700 dark:text-orange-300 tracking-wide">Website Status</CardTitle>
                    <div className="p-2 bg-orange-500/10 rounded-lg">
                      <Globe className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></div>
                      <span className="text-2xl font-bold text-orange-900 dark:text-orange-100">Live</span>
                    </div>
                    <div className="text-xs text-orange-600/70 dark:text-orange-400/70 font-medium">Published & active</div>
                  </CardContent>
                </Card>
              </div>

              {/* Enhanced Quick Actions */}
              <Card className="relative overflow-hidden bg-gradient-to-br from-gray-50/80 to-white/60 dark:from-gray-800/80 dark:to-gray-700/60 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 shadow-xl">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5" />
                <CardHeader className="relative">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl text-white shadow-lg">
                      <Globe className="h-5 w-5" />
                    </div>
                    Quick Actions
                  </CardTitle>
                  <p className="text-muted-foreground">
                    Manage your salon website efficiently
                  </p>
                </CardHeader>
                <CardContent className="relative">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Button 
                      className="h-auto p-6 flex flex-col items-center gap-3 bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
                      onClick={() => setActiveTab("editor")}
                      data-testid="button-edit-pages"
                    >
                      <Edit className="h-7 w-7" />
                      <span className="font-semibold">Edit Pages</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto p-6 flex flex-col items-center gap-3 bg-white/50 hover:bg-purple-50 dark:bg-gray-800/50 dark:hover:bg-purple-900/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
                      asChild
                    >
                      <a href={`/site/${currentSalon?.slug || 'preview'}`} target="_blank" rel="noopener noreferrer" data-testid="link-view-live-site">
                        <ExternalLink className="h-7 w-7" />
                        <span className="font-semibold">View Live Site</span>
                      </a>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto p-6 flex flex-col items-center gap-3 bg-white/50 hover:bg-green-50 dark:bg-gray-800/50 dark:hover:bg-green-900/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
                      onClick={() => setActiveTab("settings")}
                      data-testid="button-settings"
                    >
                      <Settings className="h-7 w-7" />
                      <span className="font-semibold">Settings</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto p-6 flex flex-col items-center gap-3 bg-white/50 hover:bg-orange-50 dark:bg-gray-800/50 dark:hover:bg-orange-900/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
                      onClick={() => setActiveTab("analytics")}
                      data-testid="button-analytics"
                    >
                      <BarChart3 className="h-7 w-7" />
                      <span className="font-semibold">Analytics</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Recent Activity */}
              <Card className="relative overflow-hidden bg-gradient-to-br from-gray-50/80 to-white/60 dark:from-gray-800/80 dark:to-gray-700/60 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 shadow-xl">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-blue-500/5" />
                <CardHeader className="relative">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="p-2 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl text-white shadow-lg">
                      <Clock className="h-5 w-5" />
                    </div>
                    Recent Activity
                  </CardTitle>
                  <p className="text-muted-foreground">
                    Latest updates and changes to your website
                  </p>
                </CardHeader>
                <CardContent className="relative">
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 bg-blue-50/70 dark:bg-blue-900/30 rounded-xl border border-blue-200/50 dark:border-blue-800/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300" data-testid="activity-website-update">
                      <div className="w-3 h-3 bg-blue-500 rounded-full shadow-lg shadow-blue-500/50"></div>
                      <div className="flex-1">
                        <p className="font-medium text-blue-900 dark:text-blue-100">Website sections updated</p>
                        <p className="text-xs text-blue-600/70 dark:text-blue-400/70">2 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-green-50/70 dark:bg-green-900/30 rounded-xl border border-green-200/50 dark:border-green-800/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300" data-testid="activity-booking-received">
                      <div className="w-3 h-3 bg-green-500 rounded-full shadow-lg shadow-green-500/50"></div>
                      <div className="flex-1">
                        <p className="font-medium text-green-900 dark:text-green-100">New booking received</p>
                        <p className="text-xs text-green-600/70 dark:text-green-400/70">4 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-purple-50/70 dark:bg-purple-900/30 rounded-xl border border-purple-200/50 dark:border-purple-800/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300" data-testid="activity-services-modified">
                      <div className="w-3 h-3 bg-purple-500 rounded-full shadow-lg shadow-purple-500/50"></div>
                      <div className="flex-1">
                        <p className="font-medium text-purple-900 dark:text-purple-100">Services section modified</p>
                        <p className="text-xs text-purple-600/70 dark:text-purple-400/70">1 day ago</p>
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
                      {statsLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-8 w-16 mx-auto" />
                          <Skeleton className="h-4 w-20 mx-auto" />
                          <Skeleton className="h-3 w-12 mx-auto" />
                        </div>
                      ) : (
                        <>
                          <div className="text-2xl font-bold text-blue-600" data-testid="text-analytics-total-visits">
                            {overviewStats?.monthlyVisits?.toLocaleString() || '0'}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Visits</div>
                          <div className="text-xs text-green-600 mt-1">↗ +{overviewStats?.visitGrowth || 0}%</div>
                        </>
                      )}
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      {statsLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-8 w-16 mx-auto" />
                          <Skeleton className="h-4 w-24 mx-auto" />
                          <Skeleton className="h-3 w-12 mx-auto" />
                        </div>
                      ) : (
                        <>
                          <div className="text-2xl font-bold text-purple-600" data-testid="text-analytics-avg-duration">
                            {overviewStats?.avgPerformance ? `${Math.floor(overviewStats.avgPerformance / 60)}:${String(overviewStats.avgPerformance % 60).padStart(2, '0')}` : '0:00'}
                          </div>
                          <div className="text-sm text-muted-foreground">Avg. Duration</div>
                          <div className="text-xs text-green-600 mt-1">↗ +5%</div>
                        </>
                      )}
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
                      {statsLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-8 w-12 mx-auto" />
                          <Skeleton className="h-4 w-20 mx-auto" />
                          <Skeleton className="h-3 w-12 mx-auto" />
                        </div>
                      ) : (
                        <>
                          <div className="text-2xl font-bold text-green-600" data-testid="text-analytics-bookings-count">
                            {overviewStats?.onlineBookings || 0}
                          </div>
                          <div className="text-sm text-muted-foreground">This Month</div>
                          <div className="text-xs text-green-600 mt-1">↗ +8%</div>
                        </>
                      )}
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      {statsLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-8 w-16 mx-auto" />
                          <Skeleton className="h-4 w-20 mx-auto" />
                          <Skeleton className="h-3 w-12 mx-auto" />
                        </div>
                      ) : (
                        <>
                          <div className="text-2xl font-bold text-orange-600" data-testid="text-analytics-conversion-rate">
                            {overviewStats?.avgPerformance ? `${overviewStats.avgPerformance.toFixed(1)}%` : '0%'}
                          </div>
                          <div className="text-sm text-muted-foreground">Conversion</div>
                          <div className="text-xs text-green-600 mt-1">↗ +2%</div>
                        </>
                      )}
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
      </div>
    </AppShell>
  );
}