import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Eye } from "lucide-react";
import type { Salon } from "@shared/schema";

interface SalonWithWebsite {
  id: string;
  name: string;
  slug: string;
  address?: string;
  paymentModel: string;
  subscriptionFee?: number;
  status: string;
  website?: {
    published: boolean;
    templateKey: string;
    lastUpdated: string;
  } | null;
}

interface RecentSalonsProps {
  salons: SalonWithWebsite[];
  isLoading: boolean;
}

export function RecentSalons({ salons, isLoading }: RecentSalonsProps) {
  const recentSalons = salons.slice(0, 3);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2">
          <Card>
            <div className="px-4 sm:px-6 py-4 border-b border-border">
              <Skeleton className="h-6 w-48" />
            </div>
            <div className="p-4 sm:p-6 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Skeleton className="w-12 h-12 rounded-lg flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <Skeleton className="h-4 w-32 mb-2" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="mt-3 flex justify-between items-center">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <QuickActions />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
      <div className="lg:col-span-2">
        <Card>
          <div className="px-4 sm:px-6 py-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Recently Added Salons</h3>
              <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 hidden sm:flex">
                View All
              </Button>
            </div>
          </div>
          <div className="p-4 sm:p-6">
            {recentSalons.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No salons added yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Start by adding your first salon to the platform
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentSalons.map((salon) => (
                  <div key={salon.id} className="p-4 bg-muted rounded-lg">
                    {/* Mobile Layout */}
                    <div className="block lg:hidden space-y-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-primary font-medium">
                            {salon.name.charAt(0)}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-foreground truncate" data-testid={`text-salon-name-${salon.id}`}>
                              {salon.name}
                            </p>
                            {salon.website?.published ? (
                              <Badge 
                                variant="secondary" 
                                className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 flex-shrink-0"
                                data-testid={`badge-website-status-${salon.id}`}
                              >
                                Live
                              </Badge>
                            ) : (
                              <Badge 
                                variant="secondary" 
                                className="text-xs bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 flex-shrink-0"
                                data-testid={`badge-website-status-${salon.id}`}
                              >
                                Draft
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground truncate" data-testid={`text-salon-address-${salon.id}`}>
                            {salon.address || 'Address not provided'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-foreground" data-testid={`text-salon-payment-${salon.id}`}>
                            {salon.paymentModel === 'commission' ? 'Commission' : salon.paymentModel === 'subscription' ? `£${salon.subscriptionFee}/month` : 'Hybrid'}
                          </p>
                          <p className="text-xs text-muted-foreground" data-testid={`text-salon-status-${salon.id}`}>
                            {salon.status === 'active' ? 'Active' : salon.status === 'pending' ? 'Pending Setup' : 'Suspended'}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => window.open(`/site/${salon.slug}`, '_blank')}
                            data-testid={`button-view-website-${salon.id}`}
                            className="gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span className="hidden sm:inline">Website</span>
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-view-salon-${salon.id}`}>
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Desktop Layout */}
                    <div className="hidden lg:flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                          <span className="text-primary font-medium">
                            {salon.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-foreground" data-testid={`text-salon-name-${salon.id}`}>
                              {salon.name}
                            </p>
                            {salon.website?.published ? (
                              <Badge 
                                variant="secondary" 
                                className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                data-testid={`badge-website-status-${salon.id}`}
                              >
                                Website Live
                              </Badge>
                            ) : (
                              <Badge 
                                variant="secondary" 
                                className="text-xs bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                                data-testid={`badge-website-status-${salon.id}`}
                              >
                                Website Draft
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground" data-testid={`text-salon-address-${salon.id}`}>
                            {salon.address || 'Address not provided'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="text-right">
                          <p className="text-sm font-medium text-foreground" data-testid={`text-salon-payment-${salon.id}`}>
                            {salon.paymentModel === 'commission' ? 'Commission' : salon.paymentModel === 'subscription' ? `£${salon.subscriptionFee}/month` : 'Hybrid'}
                          </p>
                          <p className="text-xs text-muted-foreground" data-testid={`text-salon-status-${salon.id}`}>
                            {salon.status === 'active' ? 'Active' : salon.status === 'pending' ? 'Pending Setup' : 'Suspended'}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => window.open(`/site/${salon.slug}`, '_blank')}
                            data-testid={`button-view-website-${salon.id}`}
                            className="gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Website
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-view-salon-${salon.id}`}>
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <QuickActions />
    </div>
  );
}

function QuickActions() {
  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
        <div className="space-y-3">
          <Button 
            className="w-full justify-between bg-primary hover:bg-primary/90"
            data-testid="button-quick-add-salon"
          >
            <span className="font-medium">Add New Salon</span>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </Button>
          
          <Button variant="secondary" className="w-full justify-between">
            <span className="font-medium">Generate Report</span>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </Button>
          
          <Button variant="secondary" className="w-full justify-between">
            <span className="font-medium">Bulk Actions</span>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </Button>
        </div>
      </Card>

      {/* Revenue Analytics */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Revenue Breakdown</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Subscription Fees</span>
            <span className="text-sm font-medium text-foreground">£18,500</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div className="bg-chart-2 h-2 rounded-full" style={{ width: '65%' }}></div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Commission Fees</span>
            <span className="text-sm font-medium text-foreground">£29,750</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div className="bg-primary h-2 rounded-full" style={{ width: '85%' }}></div>
          </div>
        </div>
      </Card>

      {/* Recent Activity */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h3>
        <div className="space-y-3">
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-chart-2 rounded-full mt-2"></div>
            <div>
              <p className="text-sm text-foreground">New salon registered</p>
              <p className="text-xs text-muted-foreground">House of Beauty - 2 hours ago</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-chart-1 rounded-full mt-2"></div>
            <div>
              <p className="text-sm text-foreground">Payment processed</p>
              <p className="text-xs text-muted-foreground">£450 commission - 4 hours ago</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-chart-4 rounded-full mt-2"></div>
            <div>
              <p className="text-sm text-foreground">Support ticket resolved</p>
              <p className="text-xs text-muted-foreground">Glamour Studio - 6 hours ago</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
