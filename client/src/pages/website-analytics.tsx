import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Globe, 
  Calendar,
  Download,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  MousePointer,
  Clock,
  Smartphone,
  Monitor,
  Tablet
} from "lucide-react";
import { useState } from "react";

interface AnalyticsData {
  overview: {
    totalVisitors: number;
    visitorGrowth: number;
    pageViews: number;
    pageViewGrowth: number;
    avgSessionDuration: number;
    sessionGrowth: number;
    bounceRate: number;
    bounceGrowth: number;
  };
  traffic: {
    direct: number;
    organic: number;
    social: number;
    referral: number;
  };
  devices: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  topPages: Array<{
    page: string;
    views: number;
    uniqueViews: number;
    avgTime: string;
  }>;
  conversions: {
    totalBookings: number;
    bookingGrowth: number;
    conversionRate: number;
    conversionGrowth: number;
    revenue: number;
    revenueGrowth: number;
  };
}

export default function WebsiteAnalytics() {
  const [dateRange, setDateRange] = useState("30d");
  const [selectedMetric, setSelectedMetric] = useState("visitors");

  const { data: analyticsData, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/admin/website/analytics", dateRange],
  });

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-analytics-title">
              Website Analytics
            </h1>
            <p className="text-muted-foreground mt-1">Monitor performance across all salon websites</p>
          </div>
          <div className="flex items-center space-x-4">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[140px]" data-testid="select-date-range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 3 months</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" data-testid="button-export">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" data-testid="button-filters">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>
        </div>

        {/* Overview Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card data-testid="card-total-visitors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Visitors</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{analyticsData?.overview.totalVisitors?.toLocaleString() || '0'}</div>
              )}
              {isLoading ? (
                <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
              ) : (
                <div className="flex items-center text-xs">
                  {(analyticsData?.overview.visitorGrowth || 0) >= 0 ? (
                    <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                  )}
                  <span className={`${(analyticsData?.overview.visitorGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(analyticsData?.overview.visitorGrowth || 0).toFixed(1)}%
                  </span>
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-page-views">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Page Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{analyticsData?.overview.pageViews?.toLocaleString() || '0'}</div>
              )}
              {isLoading ? (
                <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
              ) : (
                <div className="flex items-center text-xs">
                  {(analyticsData?.overview.pageViewGrowth || 0) >= 0 ? (
                    <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                  )}
                  <span className={`${(analyticsData?.overview.pageViewGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(analyticsData?.overview.pageViewGrowth || 0).toFixed(1)}%
                  </span>
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-avg-session">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Session</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
              ) : (
                <div className="text-2xl font-bold">
                  {analyticsData?.overview.avgSessionDuration ? 
                    `${Math.floor(analyticsData.overview.avgSessionDuration / 60)}m ${analyticsData.overview.avgSessionDuration % 60}s` : 
                    '0m 0s'
                  }
                </div>
              )}
              {isLoading ? (
                <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
              ) : (
                <div className="flex items-center text-xs">
                  {(analyticsData?.overview.sessionGrowth || 0) >= 0 ? (
                    <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                  )}
                  <span className={`${(analyticsData?.overview.sessionGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(analyticsData?.overview.sessionGrowth || 0).toFixed(1)}%
                  </span>
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-bounce-rate">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Bounce Rate</CardTitle>
              <MousePointer className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{analyticsData?.overview.bounceRate?.toFixed(1) || '0.0'}%</div>
              )}
              {isLoading ? (
                <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
              ) : (
                <div className="flex items-center text-xs">
                  {/* Bounce rate improvement is shown as positive when rate decreases */}
                  {(analyticsData?.overview.bounceGrowth || 0) <= 0 ? (
                    <ArrowDownRight className="h-3 w-3 text-green-600 mr-1" />
                  ) : (
                    <ArrowUpRight className="h-3 w-3 text-red-600 mr-1" />
                  )}
                  <span className={`${(analyticsData?.overview.bounceGrowth || 0) <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(analyticsData?.overview.bounceGrowth || 0).toFixed(1)}%
                  </span>
                  <span className="text-muted-foreground ml-1">
                    {(analyticsData?.overview.bounceGrowth || 0) <= 0 ? 'improvement' : 'vs last period'}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Analytics Tabs */}
        <Tabs defaultValue="traffic" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="traffic" data-testid="tab-traffic">Traffic Sources</TabsTrigger>
            <TabsTrigger value="devices" data-testid="tab-devices">Devices</TabsTrigger>
            <TabsTrigger value="pages" data-testid="tab-pages">Top Pages</TabsTrigger>
            <TabsTrigger value="conversions" data-testid="tab-conversions">Conversions</TabsTrigger>
          </TabsList>

          <TabsContent value="traffic" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Traffic Sources</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Direct</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">45.2%</div>
                        <div className="text-xs text-muted-foreground">5,821 visits</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-sm">Organic Search</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">32.1%</div>
                        <div className="text-xs text-muted-foreground">4,134 visits</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                        <span className="text-sm">Social Media</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">15.7%</div>
                        <div className="text-xs text-muted-foreground">2,024 visits</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm">Referral</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">7.0%</div>
                        <div className="text-xs text-muted-foreground">902 visits</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Referrers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">google.com</span>
                      <Badge variant="secondary">3,241 visits</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">instagram.com</span>
                      <Badge variant="secondary">1,532 visits</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">facebook.com</span>
                      <Badge variant="secondary">492 visits</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">bing.com</span>
                      <Badge variant="secondary">286 visits</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">twitter.com</span>
                      <Badge variant="secondary">193 visits</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="devices" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Device Usage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Monitor className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Desktop</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">52.8%</div>
                        <div className="text-xs text-muted-foreground">6,795 sessions</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Mobile</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">39.2%</div>
                        <div className="text-xs text-muted-foreground">5,041 sessions</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Tablet className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Tablet</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">8.0%</div>
                        <div className="text-xs text-muted-foreground">1,030 sessions</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Browser Usage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Chrome</span>
                      <Badge variant="secondary">68.4%</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Safari</span>
                      <Badge variant="secondary">18.2%</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Firefox</span>
                      <Badge variant="secondary">7.9%</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Edge</span>
                      <Badge variant="secondary">4.1%</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Other</span>
                      <Badge variant="secondary">1.4%</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="pages" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Pages</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-4 text-sm font-medium text-muted-foreground pb-2 border-b">
                    <span>Page</span>
                    <span>Views</span>
                    <span>Unique Views</span>
                    <span>Avg. Time</span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { page: "/", views: 8234, uniqueViews: 6521, avgTime: "2m 45s" },
                      { page: "/services", views: 4932, uniqueViews: 3841, avgTime: "3m 12s" },
                      { page: "/booking", views: 3621, uniqueViews: 2943, avgTime: "4m 23s" },
                      { page: "/about", views: 2834, uniqueViews: 2156, avgTime: "2m 18s" },
                      { page: "/contact", views: 1923, uniqueViews: 1534, avgTime: "1m 52s" },
                      { page: "/gallery", views: 1456, uniqueViews: 1203, avgTime: "3m 45s" },
                    ].map((page, index) => (
                      <div key={index} className="grid grid-cols-4 gap-4 text-sm py-2">
                        <span className="font-medium">{page.page}</span>
                        <span>{page.views.toLocaleString()}</span>
                        <span>{page.uniqueViews.toLocaleString()}</span>
                        <span>{page.avgTime}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="conversions" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card data-testid="card-total-bookings">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
                  ) : (
                    <div className="text-2xl font-bold">{analyticsData?.conversions.totalBookings?.toLocaleString() || '0'}</div>
                  )}
                  {isLoading ? (
                    <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
                  ) : (
                    <div className="flex items-center text-xs">
                      {(analyticsData?.conversions.bookingGrowth || 0) >= 0 ? (
                        <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                      )}
                      <span className={`${(analyticsData?.conversions.bookingGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Math.abs(analyticsData?.conversions.bookingGrowth || 0).toFixed(1)}%
                      </span>
                      <span className="text-muted-foreground ml-1">vs last period</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-conversion-rate">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-20 rounded"></div>
                  ) : (
                    <div className="text-2xl font-bold">{analyticsData?.conversions.conversionRate?.toFixed(1) || '0.0'}%</div>
                  )}
                  {isLoading ? (
                    <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
                  ) : (
                    <div className="flex items-center text-xs">
                      {(analyticsData?.conversions.conversionGrowth || 0) >= 0 ? (
                        <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                      )}
                      <span className={`${(analyticsData?.conversions.conversionGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Math.abs(analyticsData?.conversions.conversionGrowth || 0).toFixed(1)}%
                      </span>
                      <span className="text-muted-foreground ml-1">vs last period</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-booking-revenue">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Booking Revenue</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="text-2xl font-bold animate-pulse bg-muted h-8 w-24 rounded"></div>
                  ) : (
                    <div className="text-2xl font-bold">£{analyticsData?.conversions.revenue?.toLocaleString() || '0'}</div>
                  )}
                  {isLoading ? (
                    <div className="animate-pulse bg-muted h-4 w-24 rounded mt-1"></div>
                  ) : (
                    <div className="flex items-center text-xs">
                      {(analyticsData?.conversions.revenueGrowth || 0) >= 0 ? (
                        <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                      )}
                      <span className={`${(analyticsData?.conversions.revenueGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Math.abs(analyticsData?.conversions.revenueGrowth || 0).toFixed(1)}%
                      </span>
                      <span className="text-muted-foreground ml-1">vs last period</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Conversion Funnel</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { step: "Visited Website", visitors: 12847, percentage: 100 },
                    { step: "Viewed Services", visitors: 4932, percentage: 38.4 },
                    { step: "Started Booking", visitors: 2156, percentage: 16.8 },
                    { step: "Completed Booking", visitors: 847, percentage: 6.6 },
                  ].map((step, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{step.step}</span>
                        <div className="text-right">
                          <div className="text-sm font-medium">{step.visitors.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">{step.percentage}%</div>
                        </div>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all" 
                          style={{ width: `${step.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}