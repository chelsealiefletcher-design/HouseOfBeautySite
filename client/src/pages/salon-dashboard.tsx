import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, Users, CreditCard, Clock, Plus, BarChart3, AlertCircle, Scissors, Globe } from "lucide-react";
import { BookingList } from "@/components/booking/booking-list";
import { BookingForm } from "@/components/booking/booking-form";
import { BookingCalendar } from "@/components/booking/booking-calendar";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import ServicesManagement from "@/pages/services-management";
import StaffManagement from "@/pages/staff-management";
import { WebsiteManagement } from "@/components/website/website-management";

export default function SalonDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Get user's salon ID
  const salonId = user?.salonId;

  // Fetch salon information
  const { data: salon } = useQuery({
    queryKey: ["/api/salons", salonId],
    queryFn: () => apiRequest(`/api/salons/${salonId}`),
    enabled: !!salonId
  });

  // Fetch dashboard statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/salons", salonId, "dashboard-stats"],
    queryFn: () => apiRequest(`/api/salons/${salonId}/dashboard-stats`),
    enabled: !!salonId
  });

  // Fetch today's bookings for quick overview
  const { data: todaysBookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ["/api/salons", salonId, "bookings", "today"],
    queryFn: () => apiRequest(`/api/salons/${salonId}/bookings/today`),
    enabled: !!salonId
  });

  // Show error if no salon ID
  if (!salonId) {
    return (
      <AppShell>
        <div className="p-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You are not associated with any salon. Please contact your administrator.
            </AlertDescription>
          </Alert>
        </div>
      </AppShell>
    );
  }

  const salonName = salon?.name || "Your Salon";

  return (
    <AppShell>
      <div className="p-3 sm:p-4 lg:p-6 space-y-6">
        {/* Welcome Header */}
        <div className="rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center justify-between">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {user?.firstName ? `Welcome back, ${user.firstName}!` : 'Salon Dashboard'}
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">
                {salonName} • {format(new Date(), "EEEE, MMMM do, yyyy")}
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3">
              <BookingForm 
                salonId={salonId}
                trigger={
                  <Button 
                    size="lg" 
                    className="w-full sm:w-auto" 
                    data-testid="button-create-booking"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">New Booking</span>
                    <span className="sm:hidden">Add Booking</span>
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Today's Bookings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold" data-testid="stat-todays-bookings">
                  {stats?.todaysBookings || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">Appointments scheduled</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Weekly Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-3xl font-bold" data-testid="stat-weekly-revenue">
                  £{stats?.weeklyRevenue?.toFixed(2) || '0.00'}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">Past 7 days</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Customers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold" data-testid="stat-total-customers">
                  {stats?.totalCustomers || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">Active clients</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Staff Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold" data-testid="stat-total-staff">
                  {stats?.totalStaff || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">Team members</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <TabsTrigger 
              value="overview" 
              data-testid="tab-overview"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger 
              value="bookings" 
              data-testid="tab-bookings"
            >
              <Calendar className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Bookings</span>
            </TabsTrigger>
            <TabsTrigger 
              value="services" 
              data-testid="tab-services"
            >
              <Scissors className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Services</span>
            </TabsTrigger>
            <TabsTrigger 
              value="staff" 
              data-testid="tab-staff"
            >
              <Users className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Staff</span>
            </TabsTrigger>
            <TabsTrigger 
              value="website" 
              data-testid="tab-website"
            >
              <Globe className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Website</span>
            </TabsTrigger>
            <TabsTrigger 
              value="calendar" 
              data-testid="tab-calendar"
            >
              <Clock className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Calendar</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Today's Schedule */}
              <div className="lg:col-span-2">
                <BookingList 
                  salonId={salonId}
                  view="today"
                  showFilters={false}
                />
              </div>

              {/* Quick Actions */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="h-5 w-5" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <BookingForm 
                      salonId={salonId}
                      trigger={
                        <Button className="w-full justify-start h-12 text-left" data-testid="action-add-booking">
                          <Plus className="h-5 w-5 mr-3" />
                          <div>
                            <div className="font-medium">Add New Booking</div>
                            <div className="text-xs opacity-90">Schedule an appointment</div>
                          </div>
                        </Button>
                      }
                    />
                    <Button 
                      className="w-full justify-start h-12 text-left" 
                      variant="outline"
                      onClick={() => setActiveTab("bookings")}
                      data-testid="action-view-bookings"
                    >
                      <Calendar className="h-5 w-5 mr-3" />
                      <div>
                        <div className="font-medium">View All Bookings</div>
                        <div className="text-xs text-muted-foreground">Manage appointments</div>
                      </div>
                    </Button>
                    <Button 
                      className="w-full justify-start h-12 text-left" 
                      variant="outline"
                      onClick={() => setActiveTab("calendar")}
                      data-testid="action-view-calendar"
                    >
                      <Clock className="h-5 w-5 mr-3" />
                      <div>
                        <div className="font-medium">Calendar View</div>
                        <div className="text-xs text-muted-foreground">Schedule overview</div>
                      </div>
                    </Button>
                    <Button className="w-full justify-start h-12 text-left opacity-60 cursor-not-allowed" variant="outline" disabled>
                      <BarChart3 className="h-5 w-5 mr-3" />
                      <div>
                        <div className="font-medium">View Reports</div>
                        <div className="text-xs text-muted-foreground">Coming soon</div>
                      </div>
                    </Button>
                  </CardContent>
                </Card>

                {/* Today's Appointments Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Calendar className="h-5 w-5" />
                      Today's Schedule
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {bookingsLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    ) : todaysBookings?.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          {todaysBookings.length} appointment{todaysBookings.length !== 1 ? 's' : ''} scheduled
                        </p>
                        <Button 
                          onClick={() => setActiveTab("bookings")}
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                        >
                          View Today's Details
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No appointments scheduled for today
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* All Bookings Tab */}
          <TabsContent value="bookings">
            <BookingList 
              salonId={salonId}
              view="all"
              showFilters={true}
            />
          </TabsContent>

          {/* Services Tab */}
          <TabsContent value="services">
            <ServicesManagement salonId={salonId} />
          </TabsContent>

          {/* Staff Tab */}
          <TabsContent value="staff">
            <StaffManagement />
          </TabsContent>

          {/* Website Tab */}
          <TabsContent value="website">
            <WebsiteManagement salonId={salonId} />
          </TabsContent>

          {/* Calendar Tab */}
          <TabsContent value="calendar">
            <BookingCalendar salonId={salonId} />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
