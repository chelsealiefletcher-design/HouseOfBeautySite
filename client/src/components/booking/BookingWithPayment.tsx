import { useState } from "react";
import { BookingPayment } from "./BookingPayment";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BookingWithPaymentProps {
  salonId: string;
  bookingFormData: {
    serviceId: string;
    staffMemberId: string;
    appointmentDate: string;
    appointmentTime: string;
    customerInfo: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      notes?: string;
    };
  };
  serviceDetails: {
    name: string;
    price: number;
  };
  staffName: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface PaymentState {
  bookingId: string;
  clientSecret: string;
  service: {
    name: string;
    price: string;
  };
}

export function BookingWithPayment({
  salonId,
  bookingFormData,
  serviceDetails,
  staffName,
  onSuccess,
  onCancel,
}: BookingWithPaymentProps) {
  const [paymentState, setPaymentState] = useState<PaymentState | null>(null);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const { toast } = useToast();

  // Step 1: Create booking with payment intent
  const initializePayment = async () => {
    setIsCreatingBooking(true);
    try {
      const response = await apiRequest(
        `/api/salons/${salonId}/bookings/with-payment`,
        {
          method: "POST",
          body: JSON.stringify({
            bookingData: {
              serviceId: bookingFormData.serviceId,
              staffMemberId: bookingFormData.staffMemberId,
              appointmentDate: bookingFormData.appointmentDate,
              appointmentTime: bookingFormData.appointmentTime,
              notes: bookingFormData.customerInfo.notes || "",
            },
            customerInfo: {
              firstName: bookingFormData.customerInfo.firstName,
              lastName: bookingFormData.customerInfo.lastName,
              email: bookingFormData.customerInfo.email,
              phone: bookingFormData.customerInfo.phone,
            },
          }),
        }
      );

      setPaymentState({
        bookingId: response.booking.id,
        clientSecret: response.clientSecret,
        service: response.service,
      });
    } catch (error: any) {
      toast({
        title: "Booking Creation Failed",
        description: error.message || "Failed to create booking. Please try again.",
        variant: "destructive",
      });
      setIsCreatingBooking(false);
    }
  };

  // Step 2: Handle successful payment
  const handlePaymentSuccess = async (paymentIntentId: string) => {
    if (!paymentState) return;

    try {
      await apiRequest(`/api/payments/confirm/${paymentState.bookingId}`, {
        method: "POST",
        body: JSON.stringify({ paymentIntentId }),
      });

      // Invalidate relevant caches
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "bookings"] });

      toast({
        title: "Booking Confirmed!",
        description: "Your appointment has been booked successfully. You'll receive a confirmation email shortly.",
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      toast({
        title: "Payment Confirmation Failed",
        description: error.message || "Payment was processed but confirmation failed. Please contact the salon.",
        variant: "destructive",
      });
    }
  };

  // Step 3: Handle payment error
  const handlePaymentError = (error: string) => {
    toast({
      title: "Payment Failed",
      description: error,
      variant: "destructive",
    });
  };

  // Step 4: Handle cancellation
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
  };

  // Start payment process immediately
  if (!paymentState && !isCreatingBooking) {
    initializePayment();
  }

  // Show payment form once booking is created
  if (paymentState) {
    const appointmentDate = new Date(bookingFormData.appointmentDate);
    const formattedDate = format(appointmentDate, "EEEE, MMMM d, yyyy");

    return (
      <BookingPayment
        bookingDetails={{
          serviceName: paymentState.service.name,
          staffName: staffName,
          date: formattedDate,
          time: bookingFormData.appointmentTime,
          price: parseFloat(paymentState.service.price),
          currency: "GBP",
        }}
        clientSecret={paymentState.clientSecret}
        onPaymentSuccess={handlePaymentSuccess}
        onPaymentError={handlePaymentError}
        onCancel={handleCancel}
      />
    );
  }

  // Show loading while creating booking
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
        <p className="text-lg font-medium">Creating your booking...</p>
        <p className="text-sm text-muted-foreground mt-2">Please wait</p>
      </div>
    </div>
  );
}
