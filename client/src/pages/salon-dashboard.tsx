import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, Users, CreditCard, Clock, Plus, AlertCircle } from "lucide-react";
import { BookingList } from "@/components/booking/booking-list";
import { BookingForm } from "@/components/booking/booking-form";
import { BookingCalendar } from "@/components/booking/booking-calendar";
import ServicesManagement from "@/pages/services-management";
import StaffManagement from "@/pages/staff-management";
import { WebsiteManagement } from "@/components/website/website-management";
import SalonSettings from "@/pages/salon-settings";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";

export default function SalonDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");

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

  // Function to render content based on active section
  const renderSectionContent = () => {
    switch (activeSection) {
      case "overview":
        return (
          <>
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
                  <p className="text-xs text-muted-foreground mt-1">Scheduled today</p>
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

            {/* Today's Schedule */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Today's Appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <BookingList 
                  salonId={salonId}
                  view="today"
                  showFilters={false}
                />
              </CardContent>
            </Card>
          </>
        );
      case "bookings":
        return (
          <Card>
            <CardHeader>
              <CardTitle>All Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingList 
                salonId={salonId}
                view="all"
                showFilters={true}
              />
            </CardContent>
          </Card>
        );
      case "services":
        return <ServicesManagement />;
      case "staff":
        return <StaffManagement />;
      case "website":
        return <WebsiteManagement salonId={salonId} />;
      case "calendar":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Appointment Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingCalendar salonId={salonId} />
            </CardContent>
          </Card>
        );
      case "settings":
        return <SalonSettings />;
      default:
        return null;
    }
  };

  return (
    <AppShell 
      activeSection={activeSection}
      onSectionChange={setActiveSection}
    >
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

        {/* Dynamic Content Area */}
        {renderSectionContent()}
      </div>
    </AppShell>
  );
}
