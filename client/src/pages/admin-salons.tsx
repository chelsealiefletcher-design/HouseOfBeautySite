import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/card";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Filter, MoreVertical, CheckCircle, XCircle, Eye, DollarSign, Users, Calendar, Copy, ExternalLink } from "lucide-react";
import type { Salon } from "@shared/schema";

interface SalonWithStats extends Salon {
  stats?: {
    totalBookings: number;
    monthlyRevenue: number;
    activeStaff: number;
    customerCount: number;
  };
}

export default function AdminSalons() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedSalon, setSelectedSalon] = useState<SalonWithStats | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: salons, isLoading } = useQuery<SalonWithStats[]>({
    queryKey: ['/api/admin/salons'],
  });

  const updateSalonStatusMutation = useMutation({
    mutationFn: async ({ salonId, status }: { salonId: string; status: 'active' | 'suspended' | 'pending' }) => {
      return await apiRequest(`/api/admin/salons/${salonId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    },
    // Optimistic update - immediately update UI before server responds
    onMutate: async ({ salonId, status }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['/api/admin/salons'] });
      
      // Snapshot the previous value
      const previousSalons = queryClient.getQueryData<SalonWithStats[]>(['/api/admin/salons']);
      
      // Optimistically update to the new value
      queryClient.setQueryData<SalonWithStats[]>(['/api/admin/salons'], (old) => {
        if (!old) return old;
        return old.map(salon => 
          salon.id === salonId 
            ? { ...salon, status }
            : salon
        );
      });
      
      // Return a context object with the snapshotted value
      return { previousSalons };
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Salon status has been updated successfully.",
      });
    },
    onError: (error: any, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousSalons) {
        queryClient.setQueryData(['/api/admin/salons'], context.previousSalons);
      }
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update salon status.",
        variant: "destructive",
      });
    },
    // Always refetch after error or success to ensure we have latest data
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/salons'] });
    },
  });

  const filteredSalons = salons?.filter(salon => {
    const matchesSearch = salon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         salon.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || salon.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentModelDisplay = (model: string) => {
    switch (model) {
      case 'subscription': return 'Subscription';
      case 'commission': return 'Commission';
      case 'hybrid': return 'Hybrid';
      default: return model;
    }
  };

  return (
    <AppShell onAddSalon={() => setShowOnboarding(true)}>
      {/* Page Header */}
      <div className="bg-card border-b border-border">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-foreground" data-testid="text-salons-title">
                Salon Management
              </h1>
              <p className="text-muted-foreground mt-1">Manage and monitor all salons on the platform</p>
            </div>
            <Button 
              onClick={() => setShowOnboarding(true)}
              data-testid="button-add-salon"
            >
              Add New Salon
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="border-b border-border bg-card">
        <div className="px-4 sm:px-6 py-4">
          {/* Mobile Filter Toggle */}
          <div className="flex lg:hidden items-center justify-between mb-4">
            <span className="text-sm font-medium text-foreground">Search & Filter</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              aria-label="Toggle filters"
              data-testid="button-toggle-filters"
            >
              <Filter className="h-4 w-4 mr-2" />
              {showFilters ? 'Hide' : 'Show'} Filters
            </Button>
          </div>
          
          {/* Filter Content */}
          <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-4 ${!showFilters ? 'hidden lg:flex' : ''}`}>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search salons..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-salons"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-status-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Salon List */}
      <div className="p-4 sm:p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <Skeleton className="w-16 h-16 rounded-lg" />
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-8 w-20" />
                  </div>
                </Card>
              ))}
            </div>
          ) : filteredSalons.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="text-muted-foreground">
                <h3 className="text-lg font-medium mb-2">No salons found</h3>
                <p>No salons match your current filters.</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredSalons.map((salon) => (
                <Card key={salon.id} className="hover:shadow-lg transition-all duration-300 hover:scale-[1.02] hover:border-primary/20">
                  <div className="p-4 sm:p-6">
                    {/* Mobile Layout */}
                    <div className="block lg:hidden space-y-4">
                      {/* Header Row */}
                      <div className="flex items-start space-x-3">
                        {/* Salon Logo */}
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-gradient-to-r from-primary to-primary/80 flex items-center justify-center flex-shrink-0">
                          {salon.logoUrl ? (
                            <img src={salon.logoUrl} alt={salon.name} className="w-full h-full object-cover rounded-lg" />
                          ) : (
                            <span className="text-primary-foreground font-bold text-sm sm:text-base">
                              {salon.name.substring(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        
                        {/* Salon Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">{salon.name}</h3>
                            <Badge className={`${getStatusColor(salon.status)} text-xs flex-shrink-0 transition-all duration-300`}>
                              {salon.status}
                            </Badge>
                          </div>
                          <p className="text-muted-foreground text-sm truncate">{salon.email}</p>
                          <p className="text-muted-foreground text-xs sm:text-sm">
                            {getPaymentModelDisplay(salon.paymentModel)}
                            {salon.commissionRate && ` • ${salon.commissionRate}%`}
                          </p>
                        </div>
                      </div>
                      
                      {/* Stats Row */}
                      {salon.stats && (
                        <div className="grid grid-cols-3 gap-4 py-3 px-2 bg-muted rounded-lg">
                          <div className="text-center">
                            <div className="font-semibold text-foreground text-sm">{salon.stats.totalBookings}</div>
                            <div className="text-muted-foreground text-xs">Bookings</div>
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-foreground text-sm">£{salon.stats.monthlyRevenue.toLocaleString()}</div>
                            <div className="text-muted-foreground text-xs">Revenue</div>
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-foreground text-sm">{salon.stats.activeStaff || 0}</div>
                            <div className="text-muted-foreground text-xs">Staff</div>
                          </div>
                        </div>
                      )}
                      
                      {/* Actions Row */}
                      <div className="flex items-center justify-between pt-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedSalon(salon)}
                              data-testid={`button-view-${salon.id}`}
                              className="flex-1 mr-2"
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl">
                            <SalonDetailsModal salon={selectedSalon} />
                          </DialogContent>
                        </Dialog>
                        
                        <div className="flex space-x-2">
                          {salon.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'active' })}
                                disabled={updateSalonStatusMutation.isPending}
                                data-testid={`button-approve-${salon.id}`}
                                className="px-3 transition-all duration-200 hover:scale-105 active:scale-95"
                              >
                                {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'active' ? (
                                  <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                                ) : (
                                  <CheckCircle className="h-4 w-4" />
                                )}
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'suspended' })}
                                disabled={updateSalonStatusMutation.isPending}
                                data-testid={`button-reject-${salon.id}`}
                                className="px-3 transition-all duration-200 hover:scale-105 active:scale-95"
                              >
                                {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'suspended' ? (
                                  <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                                ) : (
                                  <XCircle className="h-4 w-4" />
                                )}
                              </Button>
                            </>
                          )}
                          
                          {salon.status === 'active' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'suspended' })}
                              disabled={updateSalonStatusMutation.isPending}
                              data-testid={`button-suspend-${salon.id}`}
                              className="px-3 transition-all duration-200 hover:scale-105 active:scale-95"
                            >
                              {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'suspended' ? (
                                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Desktop Layout */}
                    <div className="hidden lg:flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {/* Salon Logo */}
                        <div className="w-16 h-16 rounded-lg bg-gradient-to-r from-primary to-primary/80 flex items-center justify-center">
                          {salon.logoUrl ? (
                            <img src={salon.logoUrl} alt={salon.name} className="w-full h-full object-cover rounded-lg" />
                          ) : (
                            <span className="text-primary-foreground font-bold text-xl">
                              {salon.name.substring(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* Salon Info */}
                        <div className="space-y-1">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-semibold text-foreground">{salon.name}</h3>
                            <Badge className={`${getStatusColor(salon.status)} transition-all duration-300`}>
                              {salon.status}
                            </Badge>
                          </div>
                          <p className="text-muted-foreground text-sm">{salon.email}</p>
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <span>{getPaymentModelDisplay(salon.paymentModel)}</span>
                            {salon.commissionRate && (
                              <span>• {salon.commissionRate}% commission</span>
                            )}
                            {salon.address && <span>• {salon.address}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Stats & Actions */}
                      <div className="flex items-center space-x-4">
                        {salon.stats && (
                          <div className="grid grid-cols-2 gap-3 text-center text-sm">
                            <div>
                              <div className="font-semibold text-foreground">{salon.stats.totalBookings}</div>
                              <div className="text-muted-foreground">Bookings</div>
                            </div>
                            <div>
                              <div className="font-semibold text-foreground">£{salon.stats.monthlyRevenue.toLocaleString()}</div>
                              <div className="text-muted-foreground">Revenue</div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setSelectedSalon(salon)}
                                data-testid={`button-view-${salon.id}`}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl">
                              <SalonDetailsModal salon={selectedSalon} />
                            </DialogContent>
                          </Dialog>

                          {salon.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'active' })}
                                disabled={updateSalonStatusMutation.isPending}
                                data-testid={`button-approve-${salon.id}`}
                                className="transition-all duration-200 hover:scale-105 active:scale-95"
                              >
                                {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'active' ? (
                                  <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-1" />
                                ) : (
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                )}
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'suspended' })}
                                disabled={updateSalonStatusMutation.isPending}
                                data-testid={`button-reject-${salon.id}`}
                                className="transition-all duration-200 hover:scale-105 active:scale-95"
                              >
                                {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'suspended' ? (
                                  <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-1" />
                                ) : (
                                  <XCircle className="h-4 w-4 mr-1" />
                                )}
                                Reject
                              </Button>
                            </>
                          )}

                          {salon.status === 'active' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateSalonStatusMutation.mutate({ salonId: salon.id, status: 'suspended' })}
                              disabled={updateSalonStatusMutation.isPending}
                              data-testid={`button-suspend-${salon.id}`}
                              className="transition-all duration-200 hover:scale-105 active:scale-95"
                            >
                              {updateSalonStatusMutation.isPending && updateSalonStatusMutation.variables?.salonId === salon.id && updateSalonStatusMutation.variables?.status === 'suspended' ? (
                                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-1" />
                              ) : (
                                <XCircle className="h-4 w-4 mr-1" />
                              )}
                              Suspend
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
      </div>

      {showOnboarding && (
        <OnboardingModal onClose={() => setShowOnboarding(false)} />
      )}
    </AppShell>
  );
}

// Salon Details Modal Component
function SalonDetailsModal({ salon }: { salon: SalonWithStats | null }) {
  const { toast } = useToast();
  
  if (!salon) return null;

  const copyOnboardingLink = () => {
    if (!salon.onboardingToken) return;
    
    const onboardingUrl = `${window.location.origin}/onboarding/${salon.onboardingToken}`;
    navigator.clipboard.writeText(onboardingUrl).then(() => {
      toast({
        title: "Link Copied!",
        description: "Onboarding link has been copied to clipboard",
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "Failed to copy link to clipboard",
        variant: "destructive",
      });
    });
  };

  const openOnboardingLink = () => {
    if (!salon.onboardingToken) return;
    
    const onboardingUrl = `${window.location.origin}/onboarding/${salon.onboardingToken}`;
    window.open(onboardingUrl, '_blank');
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold">{salon.name}</DialogTitle>
      </DialogHeader>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        {/* Onboarding Status & Link */}
        {!salon.onboardingCompleted && salon.onboardingToken && (
          <div className="md:col-span-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <h4 className="font-medium text-foreground mb-2 flex items-center">
              <ExternalLink className="h-4 w-4 mr-2 text-amber-600" />
              Onboarding Required
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              This salon hasn't completed their setup yet. Share the onboarding link below with the salon owner.
            </p>
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                onClick={copyOnboardingLink}
                data-testid={`button-copy-onboarding-${salon.id}`}
              >
                <Copy className="h-4 w-4 mr-1" />
                Copy Link
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={openOnboardingLink}
                data-testid={`button-open-onboarding-${salon.id}`}
              >
                <ExternalLink className="h-4 w-4 mr-1" />
                Open Link
              </Button>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Link expires: {salon.onboardingExpiresAt ? new Date(salon.onboardingExpiresAt).toLocaleDateString() : 'Never'}
            </div>
          </div>
        )}

        {salon.onboardingCompleted && (
          <div className="md:col-span-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <h4 className="font-medium text-foreground mb-2 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
              Onboarding Complete
            </h4>
            <p className="text-sm text-muted-foreground">
              This salon has successfully completed their onboarding process and is ready to use the platform.
            </p>
          </div>
        )}

        {/* Basic Info */}
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-foreground mb-2">Contact Information</h4>
            <div className="space-y-2 text-sm">
              <div><span className="text-muted-foreground">Email:</span> {salon.email}</div>
              {salon.phone && <div><span className="text-muted-foreground">Phone:</span> {salon.phone}</div>}
              {salon.address && <div><span className="text-muted-foreground">Address:</span> {salon.address}</div>}
            </div>
          </div>

          <div>
            <h4 className="font-medium text-foreground mb-2">Business Model</h4>
            <div className="space-y-2 text-sm">
              <div><span className="text-muted-foreground">Model:</span> {getPaymentModelDisplay(salon.paymentModel)}</div>
              {salon.commissionRate && <div><span className="text-muted-foreground">Commission:</span> {salon.commissionRate}%</div>}
              {salon.subscriptionFee && <div><span className="text-muted-foreground">Subscription:</span> £{salon.subscriptionFee}</div>}
            </div>
          </div>
        </div>

        {/* Stats */}
        {salon.stats && (
          <div className="space-y-4">
            <h4 className="font-medium text-foreground mb-2">Performance Metrics</h4>
            <div className="grid grid-cols-2 gap-4">
              <Card className="p-3 text-center">
                <Calendar className="h-6 w-6 mx-auto mb-1 text-primary" />
                <div className="font-semibold text-foreground">{salon.stats.totalBookings}</div>
                <div className="text-xs text-muted-foreground">Total Bookings</div>
              </Card>
              <Card className="p-3 text-center">
                <DollarSign className="h-6 w-6 mx-auto mb-1 text-green-600" />
                <div className="font-semibold text-foreground">£{salon.stats.monthlyRevenue.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">Monthly Revenue</div>
              </Card>
              <Card className="p-3 text-center">
                <Users className="h-6 w-6 mx-auto mb-1 text-blue-600" />
                <div className="font-semibold text-foreground">{salon.stats.activeStaff}</div>
                <div className="text-xs text-muted-foreground">Active Staff</div>
              </Card>
              <Card className="p-3 text-center">
                <Users className="h-6 w-6 mx-auto mb-1 text-purple-600" />
                <div className="font-semibold text-foreground">{salon.stats.customerCount}</div>
                <div className="text-xs text-muted-foreground">Customers</div>
              </Card>
            </div>
          </div>
        )}
      </div>

      {salon.description && (
        <div className="mt-6">
          <h4 className="font-medium text-foreground mb-2">Description</h4>
          <p className="text-sm text-muted-foreground">{salon.description}</p>
        </div>
      )}
    </>
  );
}

function getPaymentModelDisplay(model: string) {
  switch (model) {
    case 'subscription': return 'Subscription';
    case 'commission': return 'Commission';
    case 'hybrid': return 'Hybrid';
    default: return model;
  }
}