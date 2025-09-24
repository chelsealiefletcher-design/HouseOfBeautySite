import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Globe, Eye, Edit, ExternalLink, Users, Calendar, TrendingUp, Activity } from "lucide-react";

interface WebsiteOverviewProps {
  salon: {
    id: string;
    name: string;
    slug: string;
  };
  websiteConfig?: {
    published: boolean;
    templateKey: string;
    lastUpdated: string;
  };
  stats?: {
    monthlyVisits: number;
    visitGrowth: number;
    onlineBookings: number;
    conversionRate: number;
  };
  isLoading?: boolean;
}

export function WebsiteOverview({ salon, websiteConfig, stats, isLoading }: WebsiteOverviewProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/3" />
                <div className="h-8 bg-muted rounded w-2/3" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card data-testid="card-website-status">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Website Status</span>
            <Badge variant={websiteConfig?.published ? "default" : "secondary"} data-testid="badge-publish-status">
              {websiteConfig?.published ? "Published" : "Draft"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                Template: <span className="capitalize">{websiteConfig?.templateKey || 'default'}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Last updated: {websiteConfig?.lastUpdated ? new Date(websiteConfig.lastUpdated).toLocaleDateString() : 'Never'}
              </p>
            </div>
            
            <div className="flex space-x-2">
              {websiteConfig?.published && (
                <Button variant="outline" size="sm" asChild data-testid="button-visit-live">
                  <a href={`/site/${salon.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Visit Live
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" data-testid="button-preview-site">
                <Eye className="h-4 w-4 mr-1" />
                Preview
              </Button>
              <Button size="sm" data-testid="button-edit-website">
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-monthly-visits">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Visits</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.monthlyVisits || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.visitGrowth && stats.visitGrowth > 0 ? '+' : ''}{stats?.visitGrowth || 0}% from last month
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-online-bookings">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Online Bookings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.onlineBookings || 0}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card data-testid="card-conversion-rate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.conversionRate || 0}%</div>
            <p className="text-xs text-muted-foreground">Visitors to bookings</p>
          </CardContent>
        </Card>

        <Card data-testid="card-performance-score">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">85%</div>
            <Progress value={85} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">Overall score</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}