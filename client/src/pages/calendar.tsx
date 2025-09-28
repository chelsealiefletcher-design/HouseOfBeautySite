import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingCalendar } from "@/components/booking/booking-calendar";

export default function Calendar() {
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
            Calendar
          </h1>
          <p className="text-muted-foreground">
            View your salon's appointment schedule in calendar format
          </p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Appointment Calendar</CardTitle>
              <CardDescription>
                Visual calendar view of all scheduled appointments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BookingCalendar salonId={user.salonId} />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}