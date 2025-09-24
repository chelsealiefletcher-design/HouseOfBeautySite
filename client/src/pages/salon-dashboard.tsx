import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, Users, CreditCard, Clock, Plus, BarChart3, AlertCircle } from "lucide-react";
import { BookingList } from "@/components/booking/booking-list";
import { BookingForm } from "@/components/booking/booking-form";
import { BookingCalendar } from "@/components/booking/booking-calendar";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";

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
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You are not associated with any salon. Please contact your administrator.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  const salonName = salon?.name || "Your Salon";

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {user?.firstName ? `Welcome back, ${user.firstName}!` : 'Salon Dashboard'}
            </h1>
            <p className="text-muted-foreground mt-2">
              {salonName} - {format(new Date(), "EEEE, MMMM do, yyyy")}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <BookingForm 
              salonId={salonId}
              trigger={
                <Button data-testid="button-create-booking">
                  <Plus className="h-4 w-4 mr-2" />
                  New Booking
                </Button>
              }
            />
            <Button 
              onClick={() => window.location.href = '/api/logout'}
              variant="outline"
              data-testid="button-logout"
            >
              Logout
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Today's Bookings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold text-foreground" data-testid="stat-todays-bookings">
                  {stats?.todaysBookings || 0}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Weekly Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold text-foreground" data-testid="stat-weekly-revenue">
                  £{stats?.weeklyRevenue?.toFixed(2) || '0.00'}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Customers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold text-foreground" data-testid="stat-total-customers">
                  {stats?.totalCustomers || 0}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Staff Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold text-foreground" data-testid="stat-total-staff">
                  {stats?.totalStaff || 0}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <BarChart3 className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="bookings" data-testid="tab-bookings">
              <Calendar className="h-4 w-4 mr-2" />
              Bookings
            </TabsTrigger>
            <TabsTrigger value="calendar" data-testid="tab-calendar">
              <Clock className="h-4 w-4 mr-2" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="today" data-testid="tab-today">
              <Users className="h-4 w-4 mr-2" />
              Today
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Today's Schedule */}
              <div className="lg:col-span-2">
                <BookingList 
                  salonId={salonId}
                  view="today"
                  showFilters={false}
                />
              </div>

              {/* Quick Actions */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <BookingForm 
                      salonId={salonId}
                      trigger={
                        <Button className="w-full justify-start" variant="outline" data-testid="action-add-booking">
                          <Plus className="h-4 w-4 mr-2" />
                          Add New Booking
                        </Button>
                      }
                    />
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab("bookings")}
                      data-testid="action-view-bookings"
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      View All Bookings
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab("calendar")}
                      data-testid="action-view-calendar"
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Calendar View
                    </Button>
                    <Button className="w-full justify-start" variant="outline" disabled>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      View Reports
                    </Button>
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

          {/* Calendar Tab */}
          <TabsContent value="calendar">
            <BookingCalendar salonId={salonId} />
          </TabsContent>

          {/* Today's Schedule Tab */}
          <TabsContent value="today">
            <BookingList 
              salonId={salonId}
              view="today"
              showFilters={false}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
