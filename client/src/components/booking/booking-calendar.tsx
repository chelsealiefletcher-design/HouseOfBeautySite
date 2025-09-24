import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, User, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { format, startOfWeek, endOfWeek, addDays, startOfDay, isSameDay, addWeeks, subWeeks } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { BookingForm } from "./booking-form";
import type { Booking, Customer, Service, StaffMember } from "@shared/schema";

interface BookingWithDetails extends Booking {
  customer?: Customer;
  service?: Service;
  staffMember?: StaffMember;
}

interface BookingCalendarProps {
  salonId: string;
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function BookingCalendar({ salonId }: BookingCalendarProps) {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedStaff, setSelectedStaff] = useState<string>("all");
  const [view, setView] = useState<"week" | "day">("week");

  // Calculate week boundaries
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });

  // Fetch bookings for the current week
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["/api/salons", salonId, "bookings", "week", format(weekStart, "yyyy-MM-dd"), format(weekEnd, "yyyy-MM-dd")],
    queryFn: () => apiRequest(`/api/salons/${salonId}/bookings`)
  });

  // Fetch related data
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/salons", salonId, "customers"],
    queryFn: () => apiRequest(`/api/salons/${salonId}/customers`)
  });

  const { data: services = [] } = useQuery({
    queryKey: ["/api/salons", salonId, "services"],
    queryFn: () => apiRequest(`/api/salons/${salonId}/services`)
  });

  const { data: staff = [] } = useQuery({
    queryKey: ["/api/salons", salonId, "staff"],
    queryFn: () => apiRequest(`/api/salons/${salonId}/staff`)
  });

  // Combine booking data with related entities
  const bookingsWithDetails: BookingWithDetails[] = useMemo(() => {
    return bookings
      .filter((booking: Booking) => {
        const bookingDate = new Date(booking.appointmentDate);
        return bookingDate >= weekStart && bookingDate <= weekEnd;
      })
      .map((booking: Booking) => ({
        ...booking,
        customer: customers.find((c: Customer) => c.id === booking.customerId),
        service: services.find((s: Service) => s.id === booking.serviceId),
        staffMember: staff.find((sm: StaffMember) => sm.id === booking.staffMemberId),
      }))
      .filter((booking: BookingWithDetails) => {
        if (selectedStaff === "all") return true;
        return booking.staffMemberId === selectedStaff;
      });
  }, [bookings, customers, services, staff, weekStart, weekEnd, selectedStaff]);

  // Generate time slots (9 AM to 6 PM in 30-minute intervals)
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 9; hour <= 18; hour++) {
      slots.push(`${hour.toString().padStart(2, "0")}:00`);
      if (hour < 18) {
        slots.push(`${hour.toString().padStart(2, "0")}:30`);
      }
    }
    return slots;
  }, []);

  // Generate days for the week view
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(addDays(weekStart, i));
    }
    return days;
  }, [weekStart]);

  // Get bookings for a specific day and time slot
  const getBookingsForSlot = (date: Date, timeSlot: string) => {
    return bookingsWithDetails.filter((booking) => {
      const bookingDate = new Date(booking.appointmentDate);
      const bookingTime = format(bookingDate, "HH:mm");
      return isSameDay(bookingDate, date) && bookingTime === timeSlot;
    });
  };

  // Navigate weeks
  const goToPreviousWeek = () => {
    setCurrentWeek(subWeeks(currentWeek, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeek(addWeeks(currentWeek, 1));
  };

  const goToCurrentWeek = () => {
    setCurrentWeek(new Date());
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Calendar
          </CardTitle>
          <div className="flex items-center gap-2">
            <BookingForm
              salonId={salonId}
              trigger={
                <Button size="sm" data-testid="button-add-booking">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Booking
                </Button>
              }
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mt-4">
          {/* Navigation */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToPreviousWeek} data-testid="button-prev-week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={goToCurrentWeek}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={goToNextWeek} data-testid="button-next-week">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium ml-2">
              {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
            </span>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2">
            <Select value={selectedStaff} onValueChange={setSelectedStaff}>
              <SelectTrigger className="w-40" data-testid="select-staff-filter">
                <SelectValue placeholder="All Staff" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff</SelectItem>
                {staff.map((member: StaffMember) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.userId}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Tabs value={view} onValueChange={(v) => setView(v as "week" | "day")}>
              <TabsList>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="day">Day</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={view} className="w-full">
          {/* Week View */}
          <TabsContent value="week" className="mt-0">
            <div className="overflow-x-auto">
              <div className="min-w-[800px]">
                {/* Header with days */}
                <div className="grid grid-cols-8 gap-1 mb-2">
                  <div className="p-2"></div> {/* Time column header */}
                  {weekDays.map((day) => (
                    <div key={day.toISOString()} className="p-2 text-center font-medium">
                      <div className="text-sm text-muted-foreground">
                        {format(day, "EEE")}
                      </div>
                      <div className={`text-lg ${isSameDay(day, new Date()) ? "text-primary font-bold" : ""}`}>
                        {format(day, "d")}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Time slots and bookings */}
                <div className="space-y-1">
                  {timeSlots.map((timeSlot) => (
                    <div key={timeSlot} className="grid grid-cols-8 gap-1 min-h-[60px]">
                      <div className="p-2 text-sm text-muted-foreground font-medium">
                        {timeSlot}
                      </div>
                      {weekDays.map((day) => {
                        const dayBookings = getBookingsForSlot(day, timeSlot);
                        return (
                          <div
                            key={`${day.toISOString()}-${timeSlot}`}
                            className="p-1 border border-border/50 min-h-[60px]"
                            data-testid={`calendar-slot-${format(day, "yyyy-MM-dd")}-${timeSlot}`}
                          >
                            {dayBookings.map((booking) => (
                              <div
                                key={booking.id}
                                className="mb-1 p-2 rounded text-xs border cursor-pointer hover:shadow-sm transition-shadow"
                                data-testid={`calendar-booking-${booking.id}`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-medium truncate">
                                    {booking.customer?.firstName} {booking.customer?.lastName}
                                  </span>
                                  <Badge className={`text-xs ${statusColors[booking.status as keyof typeof statusColors]}`}>
                                    {booking.status}
                                  </Badge>
                                </div>
                                <div className="text-muted-foreground truncate">
                                  {booking.service?.name}
                                </div>
                                {booking.staffMember && (
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <User className="h-3 w-3" />
                                    <span className="truncate">{booking.staffMember.userId}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Day View */}
          <TabsContent value="day" className="mt-0">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <h3 className="text-lg font-semibold">
                  {format(new Date(), "EEEE, MMMM d, yyyy")}
                </h3>
              </div>

              <div className="space-y-2">
                {timeSlots.map((timeSlot) => {
                  const dayBookings = getBookingsForSlot(new Date(), timeSlot);
                  return (
                    <div key={timeSlot} className="flex gap-4 p-4 border rounded-lg">
                      <div className="w-20 text-sm font-medium text-muted-foreground">
                        {timeSlot}
                      </div>
                      <div className="flex-1">
                        {dayBookings.length === 0 ? (
                          <div className="text-muted-foreground text-sm italic">
                            Available
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {dayBookings.map((booking) => (
                              <div
                                key={booking.id}
                                className="p-3 border rounded-lg bg-card hover:shadow-sm transition-shadow"
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="font-medium">
                                    {booking.customer?.firstName} {booking.customer?.lastName}
                                  </div>
                                  <Badge className={statusColors[booking.status as keyof typeof statusColors]}>
                                    {booking.status}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Service: </span>
                                    {booking.service?.name}
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Duration: </span>
                                    {booking.duration} minutes
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Price: </span>
                                    £{booking.totalPrice}
                                  </div>
                                  {booking.staffMember && (
                                    <div>
                                      <span className="text-muted-foreground">Staff: </span>
                                      {booking.staffMember.userId}
                                    </div>
                                  )}
                                </div>
                                {booking.notes && (
                                  <div className="mt-2 text-sm text-muted-foreground">
                                    <span className="font-medium">Notes: </span>
                                    {booking.notes}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}