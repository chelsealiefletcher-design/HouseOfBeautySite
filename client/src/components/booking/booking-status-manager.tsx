import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CreditCard, Mail, AlertCircle, CheckCircle, Clock, X, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import type { Booking, Customer, Service, StaffMember } from "@shared/schema";

interface BookingWithDetails extends Booking {
  customer?: Customer;
  service?: Service;
  staffMember?: StaffMember;
}

interface BookingStatusManagerProps {
  booking: BookingWithDetails;
  salonId: string;
  salonName: string;
  trigger?: React.ReactNode;
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function BookingStatusManager({ booking, salonId, salonName, trigger }: BookingStatusManagerProps) {
  const [open, setOpen] = useState(false);
  const [paymentStep, setPaymentStep] = useState<"details" | "payment" | "confirmation">("details");
  const [paymentIntentId, setPaymentIntentId] = useState<string>("");
  const { toast } = useToast();

  // Create payment intent mutation
  const createPaymentIntentMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/payments/create-intent", {
        method: "POST",
        body: JSON.stringify({
          amount: Math.round(parseFloat(booking.totalPrice) * 100), // Convert to pence
          currency: "gbp"
        }),
      });
    },
    onSuccess: (paymentIntent) => {
      setPaymentIntentId(paymentIntent.id);
      setPaymentStep("payment");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create payment intent",
        variant: "destructive",
      });
    },
  });

  // Confirm payment mutation
  const confirmPaymentMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/payments/confirm/${booking.id}`, {
        method: "POST",
        body: JSON.stringify({
          paymentIntentId: paymentIntentId
        }),
      });
    },
    onSuccess: () => {
      setPaymentStep("confirmation");
      // Trigger email notification
      sendBookingConfirmationMutation.mutate();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Payment confirmation failed",
        variant: "destructive",
      });
    },
  });

  // Send booking confirmation email mutation
  const sendBookingConfirmationMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/emails/booking-confirmation", {
        method: "POST",
        body: JSON.stringify({
          customerEmail: booking.customer?.email,
          salonName: salonName,
          serviceName: booking.service?.name,
          appointmentDate: format(new Date(booking.appointmentDate), "yyyy-MM-dd"),
          appointmentTime: format(new Date(booking.appointmentDate), "HH:mm"),
          totalPrice: parseFloat(booking.totalPrice)
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "dashboard-stats"] });
      toast({
        title: "Success",
        description: "Booking confirmed and confirmation email sent",
      });
      setTimeout(() => {
        setOpen(false);
        setPaymentStep("details");
        setPaymentIntentId("");
      }, 2000);
    },
    onError: () => {
      toast({
        title: "Warning",
        description: "Booking confirmed but email sending failed",
        variant: "destructive",
      });
    },
  });

  // Update booking status mutation
  const updateBookingStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      return apiRequest(`/api/salons/${salonId}/bookings/${booking.id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "dashboard-stats"] });
      toast({
        title: "Success",
        description: "Booking status updated successfully",
      });
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update booking status",
        variant: "destructive",
      });
    },
  });

  // Send reminder email mutation
  const sendReminderMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/emails/appointment-reminder", {
        method: "POST",
        body: JSON.stringify({
          customerEmail: booking.customer?.email,
          salonName: salonName,
          serviceName: booking.service?.name,
          appointmentDate: format(new Date(booking.appointmentDate), "yyyy-MM-dd"),
          appointmentTime: format(new Date(booking.appointmentDate), "HH:mm")
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Reminder email sent successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send reminder email",
        variant: "destructive",
      });
    },
  });

  const handlePayment = () => {
    createPaymentIntentMutation.mutate();
  };

  const handlePaymentConfirmation = () => {
    // Simulate payment processing
    confirmPaymentMutation.mutate();
  };

  const canConfirmBooking = booking.status === "pending";
  const canCompleteBooking = booking.status === "confirmed";
  const canCancelBooking = booking.status !== "completed" && booking.status !== "cancelled";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" data-testid={`button-manage-${booking.id}`}>
            Manage
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage Booking</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Booking Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Booking Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Customer</Label>
                  <p className="text-sm">{booking.customer?.firstName} {booking.customer?.lastName}</p>
                  <p className="text-xs text-muted-foreground">{booking.customer?.email}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <div className="mt-1">
                    <Badge className={statusColors[booking.status as keyof typeof statusColors]}>
                      {booking.status}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Service</Label>
                  <p className="text-sm">{booking.service?.name}</p>
                  <p className="text-xs text-muted-foreground">{booking.duration} minutes</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Price</Label>
                  <p className="text-sm font-semibold">£{booking.totalPrice}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Date & Time</Label>
                  <p className="text-sm">{format(new Date(booking.appointmentDate), "PPP 'at' HH:mm")}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Staff</Label>
                  <p className="text-sm">{booking.staffMember?.userId || "Unassigned"}</p>
                </div>
              </div>
              
              {booking.notes && (
                <div>
                  <Label className="text-sm font-medium">Notes</Label>
                  <p className="text-sm text-muted-foreground">{booking.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Process */}
          {paymentStep === "details" && canConfirmBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payment & Confirmation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  This booking is pending payment confirmation. Click below to process payment and confirm the booking.
                </p>
                <Button 
                  onClick={handlePayment}
                  disabled={createPaymentIntentMutation.isPending}
                  data-testid="button-process-payment"
                >
                  {createPaymentIntentMutation.isPending ? "Processing..." : "Process Payment"}
                </Button>
              </CardContent>
            </Card>
          )}

          {paymentStep === "payment" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment Simulation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    This is a mock payment interface. In production, this would integrate with Stripe's payment elements.
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="card-number">Card Number</Label>
                    <Input id="card-number" placeholder="4242 4242 4242 4242" disabled />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="expiry">Expiry</Label>
                      <Input id="expiry" placeholder="12/28" disabled />
                    </div>
                    <div>
                      <Label htmlFor="cvc">CVC</Label>
                      <Input id="cvc" placeholder="123" disabled />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center pt-4">
                  <p className="font-semibold">Total: £{booking.totalPrice}</p>
                  <Button 
                    onClick={handlePaymentConfirmation}
                    disabled={confirmPaymentMutation.isPending}
                    data-testid="button-confirm-payment"
                  >
                    {confirmPaymentMutation.isPending ? "Processing..." : "Confirm Payment"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {paymentStep === "confirmation" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Payment Successful
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Payment has been processed successfully and booking is now confirmed. A confirmation email has been sent to the customer.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {canCompleteBooking && (
                  <Button
                    variant="default"
                    onClick={() => updateBookingStatusMutation.mutate("completed")}
                    disabled={updateBookingStatusMutation.isPending}
                    data-testid="button-complete-booking"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark Completed
                  </Button>
                )}
                
                {canCancelBooking && (
                  <Button
                    variant="destructive"
                    onClick={() => updateBookingStatusMutation.mutate("cancelled")}
                    disabled={updateBookingStatusMutation.isPending}
                    data-testid="button-cancel-booking"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel Booking
                  </Button>
                )}
                
                <Button
                  variant="outline"
                  onClick={() => sendReminderMutation.mutate()}
                  disabled={sendReminderMutation.isPending}
                  data-testid="button-send-reminder"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {sendReminderMutation.isPending ? "Sending..." : "Send Reminder"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}