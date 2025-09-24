import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, User, Mail, Phone, CreditCard, MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import type { Booking, Customer, Service, StaffMember } from "@shared/schema";

interface BookingWithDetails extends Booking {
  customer?: Customer;
  service?: Service;
  staffMember?: StaffMember;
}

interface BookingListProps {
  salonId: string;
  view?: "today" | "upcoming" | "all";
  showFilters?: boolean;
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function BookingList({ salonId, view = "all", showFilters = true }: BookingListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();
  const permissions = usePermissions();
  
  // Check if user can access this salon's data
  if (!permissions.canViewBookings && !salonId) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">You don't have permission to view bookings.</p>
        </CardContent>
      </Card>
    );
  }

  // Fetch bookings based on view
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["/api/salons", salonId, "bookings", view, statusFilter],
    queryFn: () => {
      let endpoint = `/api/salons/${salonId}/bookings`;
      if (view === "today") {
        endpoint = `/api/salons/${salonId}/bookings/today`;
      } else if (view === "upcoming") {
        endpoint = `/api/salons/${salonId}/bookings/upcoming`;
      } else if (statusFilter !== "all") {
        endpoint = `/api/salons/${salonId}/bookings/status/${statusFilter}`;
      }
      return apiRequest(endpoint);
    }
  });

  // Fetch related data for bookings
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

  // Update booking status mutation
  const updateBookingMutation = useMutation({
    mutationFn: async ({ bookingId, updates }: { bookingId: string; updates: any }) => {
      return apiRequest(`/api/salons/${salonId}/bookings/${bookingId}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "dashboard-stats"] });
      toast({
        title: "Success",
        description: "Booking updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update booking",
        variant: "destructive",
      });
    },
  });

  // Combine booking data with related entities
  const bookingsWithDetails: BookingWithDetails[] = bookings.map((booking: Booking) => ({
    ...booking,
    customer: customers.find((c: Customer) => c.id === booking.customerId),
    service: services.find((s: Service) => s.id === booking.serviceId),
    staffMember: staff.find((sm: StaffMember) => sm.id === booking.staffMemberId),
  }));

  // Filter bookings based on search term
  const filteredBookings = bookingsWithDetails.filter((booking) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      booking.customer?.firstName?.toLowerCase().includes(searchLower) ||
      booking.customer?.lastName?.toLowerCase().includes(searchLower) ||
      booking.customer?.email?.toLowerCase().includes(searchLower) ||
      booking.service?.name?.toLowerCase().includes(searchLower) ||
      booking.notes?.toLowerCase().includes(searchLower)
    );
  });

  const handleStatusUpdate = (bookingId: string, newStatus: string) => {
    updateBookingMutation.mutate({
      bookingId,
      updates: { status: newStatus }
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bookings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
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
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Bookings
          {view === "today" && " - Today"}
          {view === "upcoming" && " - Upcoming"}
        </CardTitle>
        
        {showFilters && (
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <Input
              placeholder="Search bookings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
              data-testid="input-search-bookings"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="max-w-xs" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        {filteredBookings.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {searchTerm || statusFilter !== "all" 
                ? "No bookings match your filters" 
                : "No bookings found"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mobile view - Cards */}
            <div className="block md:hidden space-y-4">
              {filteredBookings.map((booking) => (
                <Card key={booking.id} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {booking.customer?.firstName} {booking.customer?.lastName}
                        </span>
                      </div>
                      <Badge className={statusColors[booking.status as keyof typeof statusColors]}>
                        {booking.status}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        {format(new Date(booking.appointmentDate), "MMM d, HH:mm")}
                      </div>
                      <div className="flex items-center gap-1">
                        <CreditCard className="h-3 w-3 text-muted-foreground" />
                        £{booking.totalPrice}
                      </div>
                    </div>
                    
                    <div className="text-sm text-muted-foreground">
                      {booking.service?.name} 
                      {booking.staffMember && ` with ${booking.staffMember.userId}`}
                    </div>
                    
                    <div className="flex gap-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          {permissions.canEditBookings && (
                            <DropdownMenuItem 
                              onClick={() => handleStatusUpdate(booking.id, "confirmed")}
                              disabled={booking.status === "confirmed" || booking.status === "completed"}
                            >
                              Mark Confirmed
                            </DropdownMenuItem>
                          )}
                          {permissions.canEditBookings && (
                            <DropdownMenuItem 
                              onClick={() => handleStatusUpdate(booking.id, "completed")}
                              disabled={booking.status === "completed" || booking.status === "cancelled"}
                            >
                              Mark Completed
                            </DropdownMenuItem>
                          )}
                          {permissions.canDeleteBookings && (
                            <DropdownMenuItem 
                              onClick={() => handleStatusUpdate(booking.id, "cancelled")}
                              disabled={booking.status === "completed" || booking.status === "cancelled"}
                            >
                              Cancel Booking
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Desktop view - Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Staff</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBookings.map((booking) => (
                    <TableRow key={booking.id} data-testid={`row-booking-${booking.id}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {booking.customer?.firstName} {booking.customer?.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {booking.customer?.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{booking.service?.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {booking.duration} minutes
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          {format(new Date(booking.appointmentDate), "MMM d, yyyy HH:mm")}
                        </div>
                      </TableCell>
                      <TableCell>
                        {booking.staffMember ? (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4 text-muted-foreground" />
                            {booking.staffMember.userId}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[booking.status as keyof typeof statusColors]}>
                          {booking.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <CreditCard className="h-4 w-4 text-muted-foreground" />
                          £{booking.totalPrice}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" data-testid={`button-actions-${booking.id}`}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            {permissions.canEditBookings && (
                              <DropdownMenuItem 
                                onClick={() => handleStatusUpdate(booking.id, "confirmed")}
                                disabled={booking.status === "confirmed" || booking.status === "completed"}
                                data-testid={`action-confirm-${booking.id}`}
                              >
                                Mark Confirmed
                              </DropdownMenuItem>
                            )}
                            {permissions.canEditBookings && (
                              <DropdownMenuItem 
                                onClick={() => handleStatusUpdate(booking.id, "completed")}
                                disabled={booking.status === "completed" || booking.status === "cancelled"}
                                data-testid={`action-complete-${booking.id}`}
                              >
                                Mark Completed
                              </DropdownMenuItem>
                            )}
                            {permissions.canDeleteBookings && (
                              <DropdownMenuItem 
                                onClick={() => handleStatusUpdate(booking.id, "cancelled")}
                                disabled={booking.status === "completed" || booking.status === "cancelled"}
                                data-testid={`action-cancel-${booking.id}`}
                              >
                                Cancel Booking
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}