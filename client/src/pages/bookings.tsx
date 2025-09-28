import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingList } from "@/components/booking/booking-list";

export default function Bookings() {
  const { user } = useAuth();
  
  if (!user?.salonId) {
    return (
      <AppShell>
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <p className="text-muted-foreground">No salon associated with your account.</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">
            Bookings
          </h1>
          <p className="text-muted-foreground">
            Manage all your salon bookings and appointments
          </p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>All Bookings</CardTitle>
              <CardDescription>
                View and manage all upcoming and past bookings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BookingList 
                salonId={user.salonId}
                view="all"
                showFilters={true}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}