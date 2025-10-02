import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  CalendarIcon, 
  Clock, 
  DollarSign, 
  User, 
  Mail, 
  Phone, 
  MessageSquare,
  ShoppingCart,
  Plus,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useAvailableSlots } from "@/hooks/useAvailableSlots";
import { useParams } from "wouter";
import type { SectionProps } from "@/components/templates/TemplateRegistry";
import { CartProvider, useCart } from "./CartContext";
import { TreatmentCart } from "./TreatmentCart";
import { ServiceSelector } from "./ServiceSelector";
import { BookingWithPayment } from "./BookingWithPayment";

interface EnhancedBookingWidgetData {
  title?: string;
  subtitle?: string;
  description?: string;
  enableMultiTreatmentBooking?: boolean;
  showQuickBooking?: boolean;
  compactMode?: boolean;
  preSelectedService?: string;
  preSelectedStaff?: string;
  availableServices?: any[];
  availableStaff?: any[];
  loggedInCustomer?: any;
  onBookingSubmit?: (bookingData: any) => Promise<void>;
  onMultiTreatmentBookingSubmit?: (cartData: any, customerData: any) => Promise<void>;
  salon?: any;
  isSubmittingBooking?: boolean;
}

interface QuickBookingFormData {
  serviceId: string;
  staffMemberId?: string;
  appointmentDate?: Date;
  appointmentTime: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}

function QuickBookingForm({ 
  services, 
  staff, 
  onSubmit, 
  isSubmitting,
  preSelectedService,
  preSelectedStaff,
  loggedInCustomer,
  salon
}: {
  services: any[];
  staff: any[];
  onSubmit: (data: any) => Promise<void>;
  isSubmitting: boolean;
  preSelectedService?: string;
  preSelectedStaff?: string;
  loggedInCustomer?: any;
  salon?: any;
}) {
  const { toast } = useToast();
  const params = useParams();
  const slug = params.slug || salon?.slug;
  const autofilledUserRef = useRef<string | null>(null);
  const [formData, setFormData] = useState<QuickBookingFormData>({
    serviceId: preSelectedService || "",
    staffMemberId: preSelectedStaff || "any",
    appointmentDate: undefined,
    appointmentTime: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    notes: "",
  });
  const [selectedService, setSelectedService] = useState<any>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [bookingFormData, setBookingFormData] = useState<any>(null);

  // Fetch available slots from the API
  const { data: availabilityData, isLoading: isLoadingSlots } = useAvailableSlots({
    slug: slug || '',
    date: formData.appointmentDate,
    serviceIds: formData.serviceId ? [formData.serviceId] : [],
    staffMemberId: formData.staffMemberId && formData.staffMemberId !== 'any' ? formData.staffMemberId : undefined
  });

  // Auto-fill customer data when logged in (only once per user to avoid overwriting edits)
  useEffect(() => {
    if (loggedInCustomer && 
        loggedInCustomer.id !== autofilledUserRef.current &&
        !formData.customerName && 
        !formData.customerEmail && 
        !formData.customerPhone) {
      const fullName = [loggedInCustomer.firstName, loggedInCustomer.lastName]
        .filter(Boolean)
        .join(' ');
      setFormData(prev => ({
        ...prev,
        customerName: fullName,
        customerEmail: loggedInCustomer.email || '',
        customerPhone: loggedInCustomer.phone || ''
      }));
      autofilledUserRef.current = loggedInCustomer.id;
    }
  }, [loggedInCustomer, formData.customerName, formData.customerEmail, formData.customerPhone]);

  // Use available slots from API or empty array
  const timeSlots = availabilityData?.slots?.map(slot => slot.time) || [];

  const handleInputChange = (field: keyof QuickBookingFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'serviceId') {
      const service = services.find(s => s.id === value);
      setSelectedService(service);
    }
  };

  const formatPrice = (price: number) => {
    // Use salon's currency if available, otherwise default to GBP
    const currency = 'GBP'; // TODO: Get from salon context
    const locale = currency === 'GBP' ? 'en-GB' : 'en-US';
    
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  const formatDuration = (duration: number) => {
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  };

  const validateForm = () => {
    const errors: string[] = [];
    
    if (!formData.serviceId) errors.push("Please select a service");
    if (!formData.appointmentDate) errors.push("Please select a date");
    if (!formData.appointmentTime) errors.push("Please select a time");
    if (!formData.staffMemberId || formData.staffMemberId === "") errors.push("Please select a staff member");
    if (!formData.customerName.trim()) errors.push("Please enter your name");
    if (!formData.customerEmail.trim()) errors.push("Please enter your email");
    if (!formData.customerPhone.trim()) errors.push("Please enter your phone number");
    
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validateForm();
    if (errors.length > 0) {
      toast({
        title: "Please complete the form",
        description: errors.join(". "),
        variant: "destructive",
      });
      return;
    }

    // Split full name into first and last name
    const nameParts = formData.customerName.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    // Ensure we have a valid staff member ID
    const staffMemberId = formData.staffMemberId === "any" ? staff[0]?.id : formData.staffMemberId;
    
    if (!staffMemberId) {
      toast({
        title: "Staff Selection Required",
        description: "Please select a staff member for your appointment.",
        variant: "destructive",
      });
      return;
    }
    
    // Format date in local timezone to avoid UTC conversion issues
    const year = formData.appointmentDate?.getFullYear();
    const month = String(formData.appointmentDate?.getMonth()! + 1).padStart(2, '0');
    const day = String(formData.appointmentDate?.getDate()).padStart(2, '0');
    const localDateString = `${year}-${month}-${day}`;
    
    // Prepare booking data for payment step
    setBookingFormData({
      serviceId: formData.serviceId,
      staffMemberId: staffMemberId,
      appointmentDate: localDateString,
      appointmentTime: formData.appointmentTime,
      customerInfo: {
        firstName: firstName,
        lastName: lastName || 'Customer',
        email: formData.customerEmail,
        phone: formData.customerPhone || 'Not provided',
        notes: formData.notes || '',
      },
    });
    
    // Move to payment step
    setShowPayment(true);
  };

  // Show payment step if form is submitted
  if (showPayment && bookingFormData && salon?.id) {
    const staffMember = staff.find(s => s.id === bookingFormData.staffMemberId);
    const staffName = staffMember 
      ? (staffMember.name || `${staffMember.firstName || ''} ${staffMember.lastName || ''}`.trim() || 'Staff Member')
      : 'Staff Member';

    return (
      <BookingWithPayment
        salonId={salon.id}
        bookingFormData={bookingFormData}
        serviceDetails={{
          name: selectedService?.name || 'Service',
          price: selectedService?.price ? parseFloat(selectedService.price) : 0,
        }}
        staffName={staffName}
        onSuccess={() => {
          toast({
            title: "Booking Successful!",
            description: "Your appointment has been confirmed.",
          });
          // Reset form
          setShowPayment(false);
          setBookingFormData(null);
          setFormData({
            serviceId: preSelectedService || "",
            staffMemberId: preSelectedStaff || "any",
            appointmentDate: undefined,
            appointmentTime: "",
            customerName: "",
            customerEmail: "",
            customerPhone: "",
            notes: "",
          });
        }}
        onCancel={() => {
          setShowPayment(false);
          setBookingFormData(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Service Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Service *</label>
        <Select 
          value={formData.serviceId} 
          onValueChange={(value) => handleInputChange('serviceId', value)}
        >
          <SelectTrigger data-testid="select-service">
            <SelectValue placeholder="Choose a service" />
          </SelectTrigger>
          <SelectContent>
            {services.map(service => (
              <SelectItem key={service.id} value={service.id}>
                <div className="flex items-center justify-between w-full">
                  <span>{service.name}</span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    {formatPrice(service.price)} • {formatDuration(service.duration)}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedService && (
          <div className="p-3 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">{selectedService.name}</span>
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  {formatDuration(selectedService.duration)}
                </span>
                <span className="flex items-center font-semibold">
                  <DollarSign className="w-4 h-4 mr-1" />
                  {formatPrice(selectedService.price)}
                </span>
              </div>
            </div>
            {selectedService.description && (
              <p className="text-sm text-muted-foreground mt-1">
                {selectedService.description}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Staff Selection */}
      {staff.length > 0 && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Staff Member *</label>
          <Select 
            value={formData.staffMemberId} 
            onValueChange={(value) => handleInputChange('staffMemberId', value)}
          >
            <SelectTrigger data-testid="select-staff">
              <SelectValue placeholder="Select staff member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any available staff</SelectItem>
              {staff.map(staffMember => (
                <SelectItem key={staffMember.id} value={staffMember.id}>
                  {staffMember.name || `${staffMember.firstName || ''} ${staffMember.lastName || ''}`.trim() || 'Staff Member'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Date & Time Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Date *</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start" data-testid="select-date">
                <CalendarIcon className="w-4 h-4 mr-2" />
                {formData.appointmentDate ? format(formData.appointmentDate, "PPP") : "Select date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.appointmentDate}
                onSelect={(date) => handleInputChange('appointmentDate', date)}
                disabled={(date) => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const checkDate = new Date(date);
                  checkDate.setHours(0, 0, 0, 0);
                  return checkDate < today;
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Time *</label>
          <Select 
            value={formData.appointmentTime} 
            onValueChange={(value) => handleInputChange('appointmentTime', value)}
            disabled={isLoadingSlots || !formData.appointmentDate || !formData.serviceId}
          >
            <SelectTrigger data-testid="select-time">
              {isLoadingSlots ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading slots...
                </div>
              ) : (
                <SelectValue placeholder={
                  !formData.appointmentDate || !formData.serviceId 
                    ? "Select date and service first"
                    : timeSlots.length === 0 && formData.appointmentDate && formData.serviceId
                    ? "No slots available"
                    : "Select time"
                } />
              )}
            </SelectTrigger>
            <SelectContent>
              {timeSlots.length > 0 ? (
                timeSlots.map(time => {
                  // Parse time in HH:mm format and format to 12-hour
                  const [hours, minutes] = time.split(':').map(Number);
                  const date = new Date();
                  date.setHours(hours, minutes, 0, 0);
                  return (
                    <SelectItem key={time} value={time}>
                      {format(date, "h:mm a")}
                    </SelectItem>
                  );
                })
              ) : (
                <SelectItem value="_placeholder" disabled>
                  {formData.appointmentDate && formData.serviceId 
                    ? "No available time slots for this date"
                    : "Please select a date and service first"}
                </SelectItem>
              )}
            </SelectContent>
          </Select>
          {!formData.appointmentDate || !formData.serviceId ? (
            <p className="text-xs text-muted-foreground">
              Please select a service and date to see available times
            </p>
          ) : availabilityData && !availabilityData.available ? (
            <p className="text-xs text-destructive">
              {availabilityData.message || 'No slots available for selected date'}
            </p>
          ) : null}
        </div>
      </div>

      {/* Customer Information */}
      <Separator />
      <div className="space-y-4">
        <h3 className="font-medium">Your Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Full Name *</label>
            <Input
              placeholder="Enter your full name"
              value={formData.customerName}
              onChange={(e) => handleInputChange('customerName', e.target.value)}
              data-testid="input-customer-name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Phone Number *</label>
            <Input
              placeholder="Enter your phone number"
              value={formData.customerPhone}
              onChange={(e) => handleInputChange('customerPhone', e.target.value)}
              data-testid="input-customer-phone"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Email Address *</label>
          <Input
            type="email"
            placeholder="Enter your email address"
            value={formData.customerEmail}
            onChange={(e) => handleInputChange('customerEmail', e.target.value)}
            data-testid="input-customer-email"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Special Requests (Optional)</label>
          <Textarea
            placeholder="Any special requests or notes..."
            value={formData.notes}
            onChange={(e) => handleInputChange('notes', e.target.value)}
            className="resize-none"
            rows={3}
            data-testid="input-notes"
          />
        </div>
      </div>

      <Button 
        onClick={handleSubmit}
        className="w-full"
        disabled={isSubmitting}
        data-testid="submit-booking"
      >
        {isSubmitting ? "Submitting..." : "Book Appointment"}
      </Button>
    </div>
  );
}

function MultiTreatmentBookingForm({ 
  services, 
  staff, 
  onSubmit, 
  isSubmitting,
  loggedInCustomer 
}: {
  services: any[];
  staff: any[];
  onSubmit: (cartData: any, customerData: any) => Promise<void>;
  isSubmitting: boolean;
  loggedInCustomer?: any;
}) {
  const { cartItems, cartSummary, validateCart, clearCart } = useCart();
  const { toast } = useToast();
  const [showServiceSelector, setShowServiceSelector] = useState(false);
  const autofilledUserRef = useRef<string | null>(null);
  const [customerData, setCustomerData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    notes: "",
  });

  // Auto-fill customer data when logged in (only once per user to avoid overwriting edits)
  useEffect(() => {
    if (loggedInCustomer && 
        loggedInCustomer.id !== autofilledUserRef.current &&
        !customerData.customerName && 
        !customerData.customerEmail && 
        !customerData.customerPhone) {
      const fullName = [loggedInCustomer.firstName, loggedInCustomer.lastName]
        .filter(Boolean)
        .join(' ');
      setCustomerData(prev => ({
        ...prev,
        customerName: fullName,
        customerEmail: loggedInCustomer.email || '',
        customerPhone: loggedInCustomer.phone || ''
      }));
      autofilledUserRef.current = loggedInCustomer.id;
    }
  }, [loggedInCustomer, customerData.customerName, customerData.customerEmail, customerData.customerPhone]);

  const handleCustomerDataChange = (field: string, value: string) => {
    setCustomerData(prev => ({ ...prev, [field]: value }));
  };

  const validateCustomerForm = () => {
    const errors: string[] = [];
    
    if (!customerData.customerName.trim()) errors.push("Please enter your name");
    if (!customerData.customerEmail.trim()) errors.push("Please enter your email");
    
    return errors;
  };

  const handleSubmit = async () => {
    const cartErrors = validateCart();
    const customerErrors = validateCustomerForm();
    const allErrors = [...cartErrors, ...customerErrors];

    if (allErrors.length > 0) {
      toast({
        title: "Please complete the form",
        description: allErrors.join(". "),
        variant: "destructive",
      });
      return;
    }

    try {
      await onSubmit(cartItems, customerData);
      // Clear cart on successful submission
      clearCart();
    } catch (error) {
      // Error handling is done by the parent component
    }
  };

  return (
    <div className="space-y-6">
      {/* Cart Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Selected Treatments</h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowServiceSelector(true)}
              data-testid="add-treatments-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Treatments
            </Button>
            <TreatmentCart 
              availableStaff={staff}
              onCheckout={() => {}} // Checkout handled by this form
              disabled={isSubmitting}
            />
          </div>
        </div>

        {cartSummary.itemCount === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No treatments selected</p>
              <Button
                variant="outline"
                onClick={() => setShowServiceSelector(true)}
                className="mt-2"
                data-testid="select-treatments-empty"
              >
                Select Treatments
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total Treatments:</span>
                  <span>{cartSummary.itemCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total Duration:</span>
                  <span>{Math.floor(cartSummary.totalDuration / 60)}h {cartSummary.totalDuration % 60}m</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Total Price:</span>
                  <span>${(cartSummary.totalPrice || 0).toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Customer Information */}
      <Separator />
      <div className="space-y-4">
        <h3 className="font-medium">Your Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Full Name *</label>
            <Input
              placeholder="Enter your full name"
              value={customerData.customerName}
              onChange={(e) => handleCustomerDataChange('customerName', e.target.value)}
              data-testid="input-customer-name-multi"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Phone Number</label>
            <Input
              placeholder="Enter your phone number"
              value={customerData.customerPhone}
              onChange={(e) => handleCustomerDataChange('customerPhone', e.target.value)}
              data-testid="input-customer-phone-multi"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Email Address *</label>
          <Input
            type="email"
            placeholder="Enter your email address"
            value={customerData.customerEmail}
            onChange={(e) => handleCustomerDataChange('customerEmail', e.target.value)}
            data-testid="input-customer-email-multi"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Special Requests (Optional)</label>
          <Textarea
            placeholder="Any special requests or notes..."
            value={customerData.notes}
            onChange={(e) => handleCustomerDataChange('notes', e.target.value)}
            className="resize-none"
            rows={3}
            data-testid="input-notes-multi"
          />
        </div>
      </div>

      <Button 
        onClick={handleSubmit}
        className="w-full"
        disabled={isSubmitting || cartSummary.itemCount === 0}
        data-testid="submit-multi-booking"
      >
        {isSubmitting ? "Submitting..." : `Book ${cartSummary.itemCount} Treatment${cartSummary.itemCount !== 1 ? 's' : ''}`}
      </Button>

      <ServiceSelector
        services={services}
        open={showServiceSelector}
        onOpenChange={setShowServiceSelector}
        disabled={isSubmitting}
      />
    </div>
  );
}

function EnhancedBookingWidgetContent({ data, theme, className = "" }: SectionProps) {
  const bookingData = data as EnhancedBookingWidgetData;
  const { toast } = useToast();

  // Default values
  const title = bookingData.title || "Book Your Appointment";
  const subtitle = bookingData.subtitle || "";
  const description = bookingData.description || "Choose your service and preferred time";
  const enableMultiTreatmentBooking = bookingData.enableMultiTreatmentBooking !== false;
  const showQuickBooking = bookingData.showQuickBooking !== false;
  const compactMode = bookingData.compactMode || false;
  
  const availableServices = bookingData.availableServices || [];
  const availableStaff = bookingData.availableStaff || [];
  const isSubmitting = bookingData.isSubmittingBooking || false;

  const handleQuickBooking = async (bookingFormData: any) => {
    if (bookingData.onBookingSubmit) {
      await bookingData.onBookingSubmit(bookingFormData);
    }
  };

  const handleMultiTreatmentBooking = async (cartData: any, customerData: any) => {
    if (bookingData.onMultiTreatmentBookingSubmit) {
      await bookingData.onMultiTreatmentBookingSubmit(cartData, customerData);
    }
  };

  return (
    <section className={`py-12 bg-background ${className}`} data-testid="enhanced-booking-widget">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">{title}</h2>
            {subtitle && <p className="text-lg text-muted-foreground mb-4">{subtitle}</p>}
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>

          {/* Booking Interface */}
          <Card>
            <CardContent className="p-6">
              {enableMultiTreatmentBooking && showQuickBooking ? (
                <Tabs defaultValue="quick" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="quick" data-testid="quick-booking-tab">
                      Quick Booking
                    </TabsTrigger>
                    <TabsTrigger value="multi" data-testid="multi-treatment-tab">
                      Multiple Treatments
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="quick" className="mt-6">
                    <QuickBookingForm
                      services={availableServices}
                      staff={availableStaff}
                      onSubmit={handleQuickBooking}
                      isSubmitting={isSubmitting}
                      preSelectedService={bookingData.preSelectedService}
                      preSelectedStaff={bookingData.preSelectedStaff}
                      loggedInCustomer={bookingData.loggedInCustomer}
                      salon={bookingData.salon}
                    />
                  </TabsContent>
                  
                  <TabsContent value="multi" className="mt-6">
                    <MultiTreatmentBookingForm
                      services={availableServices}
                      staff={availableStaff}
                      onSubmit={handleMultiTreatmentBooking}
                      isSubmitting={isSubmitting}
                      loggedInCustomer={bookingData.loggedInCustomer}
                    />
                  </TabsContent>
                </Tabs>
              ) : enableMultiTreatmentBooking ? (
                <MultiTreatmentBookingForm
                  services={availableServices}
                  staff={availableStaff}
                  onSubmit={handleMultiTreatmentBooking}
                  isSubmitting={isSubmitting}
                  loggedInCustomer={bookingData.loggedInCustomer}
                />
              ) : (
                <QuickBookingForm
                  services={availableServices}
                  staff={availableStaff}
                  onSubmit={handleQuickBooking}
                  isSubmitting={isSubmitting}
                  preSelectedService={bookingData.preSelectedService}
                  preSelectedStaff={bookingData.preSelectedStaff}
                  loggedInCustomer={bookingData.loggedInCustomer}
                  salon={bookingData.salon}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

export function EnhancedBookingWidget({ data, theme, className = "" }: SectionProps) {
  return (
    <CartProvider>
      <EnhancedBookingWidgetContent data={data} theme={theme} className={className} />
    </CartProvider>
  );
}