import { useParams, useLocation } from "wouter";
import { useEffect, useState } from "react";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { usePublicSalonData, useCreatePublicBooking, useCreatePublicMultiTreatmentBooking } from "@/hooks/usePublicSalonData";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CartProvider } from "@/components/booking/CartContext";
import { EnhancedBookingWidget } from "@/components/booking/EnhancedBookingWidget";
import { PublicSalonHeader } from "@/components/public/PublicSalonHeader";
import { useSalonAuth } from "@/hooks/useSalonAuth";

export function PublicSalonBooking() {
  const params = useParams();
  const [location] = useLocation();
  const slug = params.slug;
  const { toast } = useToast();
  
  // Check if customer is logged in
  const { customer: loggedInCustomer, isAuthenticated } = useSalonAuth(slug);
  
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [preSelectedService, setPreSelectedService] = useState<string>("");
  const [preSelectedStaff, setPreSelectedStaff] = useState<string>("");
  
  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
    templateKey,
  } = usePublicSalonData(slug || "", "booking");

  const { 
    createBookingAsync, 
    isPending: isSubmittingBooking, 
    isError: isBookingError, 
    error: bookingError 
  } = useCreatePublicBooking(slug || "");

  const { 
    createMultiTreatmentBookingAsync, 
    isPending: isSubmittingMultiBooking, 
    isError: isMultiBookingError, 
    error: multiBookingError 
  } = useCreatePublicMultiTreatmentBooking(slug || "");

  // Extract query parameters for pre-selection
  useEffect(() => {
    const searchParams = new URLSearchParams(location.split('?')[1] || '');
    const serviceId = searchParams.get('service');
    const staffId = searchParams.get('staff');
    
    if (serviceId) setPreSelectedService(serviceId);
    if (staffId) setPreSelectedStaff(staffId);
  }, [location]);

  // SEO meta tags are handled by server-side seoInjection middleware
  // No need for client-side override

  // Handle single-treatment booking submission
  const handleBookingSubmit = async (bookingData: any) => {
    try {
      await createBookingAsync({
        ...bookingData,
        preSelectedService,
        preSelectedStaff,
      });
      
      setBookingSuccess(true);
      toast({
        title: "Booking Request Sent!",
        description: "We'll contact you soon to confirm your appointment.",
      });
      
      // Scroll to top to show success message
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
    } catch (error) {
      console.error('Booking error:', error);
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Please try again or call us directly.",
        variant: "destructive",
      });
    }
  };

  // Handle multi-treatment booking submission
  const handleMultiTreatmentBookingSubmit = async (cartData: any[], customerData: any) => {
    try {
      await createMultiTreatmentBookingAsync({
        cartData,
        customerData,
      });
      
      setBookingSuccess(true);
      toast({
        title: "Multi-Treatment Booking Sent!",
        description: `Your booking for ${cartData.length} treatment${cartData.length !== 1 ? 's' : ''} has been submitted. We'll contact you soon to confirm.`,
      });
      
      // Scroll to top to show success message
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
    } catch (error) {
      console.error('Multi-treatment booking error:', error);
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Please try again or call us directly.",
        variant: "destructive",
      });
    }
  };

  // Success state after booking
  if (bookingSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Booking Request Sent!</h1>
            <p className="text-gray-600">
              Thank you for your booking request. We'll contact you within 24 hours to confirm your appointment.
            </p>
          </div>
          
          <div className="space-y-3">
            <p className="text-sm text-gray-500">
              Need immediate assistance? Call us directly:
            </p>
            {pageData?.salon?.phone && (
              <Button
                variant="outline"
                onClick={() => window.location.href = `tel:${pageData.salon.phone}`}
                data-testid="call-button"
              >
                {pageData.salon.phone}
              </Button>
            )}
          </div>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => setBookingSuccess(false)}
              variant="outline"
              data-testid="book-another-button"
            >
              Book Another Service
            </Button>
            
            <Button
              onClick={() => window.location.href = `/site/${slug}`}
              data-testid="go-home-button"
            >
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8 space-y-8">
          <div className="text-center space-y-4">
            <Skeleton className="h-12 w-64 mx-auto" />
            <Skeleton className="h-4 w-full max-w-lg mx-auto" />
          </div>
          
          {/* Booking form skeleton */}
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            </div>
            <Skeleton className="h-12 w-full" />
          </div>
          
          {/* Services grid skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="border rounded-lg p-4 space-y-4">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load booking page";
    
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Booking Unavailable</h1>
            <p className="text-gray-600">
              We're having trouble loading the booking page. Please try calling us directly.
            </p>
          </div>
          
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => refetch()}
              variant="outline"
              data-testid="retry-button"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            
            {pageData?.salon?.phone && (
              <Button
                onClick={() => window.location.href = `tel:${pageData.salon.phone}`}
                data-testid="call-directly-button"
              >
                Call Directly
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Success state - render EnhancedBookingWidget directly with proper data structure
  if (pageData) {
    return (
      <CartProvider>
        <div className="public-salon-booking min-h-screen bg-background" data-testid="public-salon-booking">
          <PublicSalonHeader 
            salonSlug={slug || ''}
            salonName={pageData.salon.name}
            salonLogo={pageData.salon.logoUrl}
            primaryColor={pageData.salon.primaryColor}
          />
          <div className="container mx-auto px-4 py-8">
            <EnhancedBookingWidget 
              data={{
                title: `Book Your ${pageData?.salon?.name || 'Salon'} Experience`,
                subtitle: "SCHEDULE YOUR PERFECT APPOINTMENT", 
                description: "Select your preferred treatments and schedule your appointment. Choose from individual services or create a personalized multi-treatment experience.",
                availableServices: pageData?.featuredServices || [],
                availableStaff: pageData?.staff || [],
                salon: pageData?.salon,
                preSelectedService,
                preSelectedStaff,
                loggedInCustomer,
                onBookingSubmit: handleBookingSubmit,
                onMultiTreatmentBookingSubmit: handleMultiTreatmentBookingSubmit,
                enableMultiTreatmentBooking: true,
                showQuickBooking: true,
                isSubmittingBooking: isSubmittingBooking || isSubmittingMultiBooking
              }}
            />
          </div>
        </div>
      </CartProvider>
    );
  }

  return null;
}