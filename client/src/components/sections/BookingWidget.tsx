import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Clock, DollarSign, User, Mail, Phone, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface BookingWidgetData {
  title?: string;
  subtitle?: string;
  description?: string;
  showServiceSelection?: boolean;
  showStaffSelection?: boolean;
  showDateSelection?: boolean;
  showTimeSelection?: boolean;
  showCustomerForm?: boolean;
  compactMode?: boolean;
  preSelectedService?: string;
  preSelectedStaff?: string;
  availableServices?: any[];
  availableStaff?: any[];
  onBookingSubmit?: (bookingData: any) => Promise<void>;
  salon?: any;
  isSubmittingBooking?: boolean;
}

interface BookingFormData {
  serviceId: string;
  staffMemberId?: string;
  appointmentDate?: Date;
  appointmentTime: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}

export function BookingWidget({ data, theme, className = "" }: SectionProps) {
  const bookingData = data as BookingWidgetData;
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<BookingFormData>({
    serviceId: bookingData.preSelectedService || "",
    staffMemberId: bookingData.preSelectedStaff || "",
    appointmentDate: undefined,
    appointmentTime: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Use mutation loading state from parent if available
  const isBookingSubmitting = bookingData.isSubmittingBooking || isSubmitting;
  const [selectedService, setSelectedService] = useState<any>(null);
  
  // Default values
  const title = bookingData.title || "Book Your Appointment";
  const subtitle = bookingData.subtitle || "";
  const description = bookingData.description || "Choose your service and preferred time";
  const compactMode = bookingData.compactMode || false;
  const showServiceSelection = bookingData.showServiceSelection !== false;
  const showStaffSelection = bookingData.showStaffSelection !== false;
  const showDateSelection = bookingData.showDateSelection !== false;
  const showTimeSelection = bookingData.showTimeSelection !== false;
  const showCustomerForm = bookingData.showCustomerForm !== false;
  
  const availableServices = bookingData.availableServices || [];
  const availableStaff = bookingData.availableStaff || [];

  // Generate time slots (9 AM to 6 PM, 30-minute intervals)
  const timeSlots = [];
  for (let hour = 9; hour <= 17; hour++) {
    timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 17) {
      timeSlots.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }

  // Update selected service when service ID changes
  useEffect(() => {
    if (formData.serviceId) {
      const service = availableServices.find(s => s.id === formData.serviceId);
      setSelectedService(service);
    } else {
      setSelectedService(null);
    }
  }, [formData.serviceId, availableServices]);

  const handleInputChange = (field: keyof BookingFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatPrice = (price: number) => {
    // Use salon's currency if available, otherwise default to GBP
    const currency = bookingData?.salon?.currency || 'GBP';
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
    if (!formData.customerName.trim()) errors.push("Please enter your name");
    if (!formData.customerEmail.trim()) errors.push("Please enter your email");
    
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (errors.length > 0) {
      toast({
        title: "Please complete all required fields",
        description: errors.join(", "),
        variant: "destructive",
      });
      return;
    }

    // Only set local loading if not using mutation loading
    if (!bookingData.isSubmittingBooking) {
      setIsSubmitting(true);
    }

    try {
      const bookingPayload = {
        customer: {
          firstName: formData.customerName.split(' ')[0] || formData.customerName,
          lastName: formData.customerName.split(' ').slice(1).join(' ') || '',
          email: formData.customerEmail,
          phone: formData.customerPhone,
        },
        serviceId: formData.serviceId,
        staffMemberId: formData.staffMemberId || null,
        appointmentDate: formData.appointmentDate?.toISOString(),
        appointmentTime: formData.appointmentTime,
        duration: selectedService?.duration || 60,
        totalPrice: selectedService?.price || 0,
        notes: formData.notes,
      };

      if (bookingData.onBookingSubmit) {
        await bookingData.onBookingSubmit(bookingPayload);
      } else {
        // Fallback: simulate booking submission
        await new Promise(resolve => setTimeout(resolve, 1500));
        toast({
          title: "Booking Request Sent!",
          description: "We'll contact you soon to confirm your appointment.",
        });
      }

      // Reset form
      setFormData({
        serviceId: "",
        staffMemberId: "",
        appointmentDate: undefined,
        appointmentTime: "",
        customerName: "",
        customerEmail: "",
        customerPhone: "",
        notes: "",
      });

    } catch (error) {
      console.error('Booking submission error:', error);
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Please try again or call us directly.",
        variant: "destructive",
      });
    } finally {
      // Only clear local loading if we set it
      if (!bookingData.isSubmittingBooking) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <section className={`booking-widget py-8 ${className}`} data-testid="booking-widget">
      <div className="container mx-auto px-4">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            {subtitle && (
              <div 
                className="text-sm font-medium uppercase tracking-wide mb-2"
                style={{ color: theme?.colors?.primary }}
                data-testid="booking-subtitle"
              >
                {subtitle}
              </div>
            )}
            
            <CardTitle 
              className="text-2xl md:text-3xl"
              style={{ 
                color: theme?.colors?.text,
                fontFamily: theme?.typography?.headingFont 
              }}
              data-testid="booking-title"
            >
              {title}
            </CardTitle>
            
            {description && (
              <p 
                className="text-gray-600 mt-2"
                data-testid="booking-description"
              >
                {description}
              </p>
            )}
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" data-testid="booking-form">
              {/* Service Selection */}
              {showServiceSelection && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Service <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formData.serviceId}
                    onValueChange={(value) => handleInputChange('serviceId', value)}
                    data-testid="service-select"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableServices.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          <div className="flex justify-between items-center w-full">
                            <span>{service.name}</span>
                            <div className="flex items-center gap-2 ml-4">
                              <Badge variant="secondary" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {formatDuration(service.duration)}
                              </Badge>
                              <span className="font-medium">
                                {formatPrice(service.price)}
                              </span>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {selectedService && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{selectedService.name}</h4>
                          {selectedService.description && (
                            <p className="text-sm text-gray-600 mt-1">
                              {selectedService.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">
                            {formatPrice(selectedService.price)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatDuration(selectedService.duration)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Staff Selection */}
              {showStaffSelection && availableStaff.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Staff Member (Optional)
                  </label>
                  <Select
                    value={formData.staffMemberId}
                    onValueChange={(value) => handleInputChange('staffMemberId', value)}
                    data-testid="staff-select"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Any available staff member" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Any available staff member</SelectItem>
                      {availableStaff.map((staff) => (
                        <SelectItem key={staff.id} value={staff.id}>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span>{staff.name || `${staff.firstName} ${staff.lastName}`}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Date and Time Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Selection */}
                {showDateSelection && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Date <span className="text-red-500">*</span>
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                          data-testid="date-picker"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.appointmentDate ? (
                            format(formData.appointmentDate, "PPP")
                          ) : (
                            "Pick a date"
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.appointmentDate}
                          onSelect={(date) => handleInputChange('appointmentDate', date)}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                )}

                {/* Time Selection */}
                {showTimeSelection && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Time <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={formData.appointmentTime}
                      onValueChange={(value) => handleInputChange('appointmentTime', value)}
                      data-testid="time-select"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose time" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((time) => (
                          <SelectItem key={time} value={time}>
                            {format(new Date(`2000-01-01T${time}`), "h:mm a")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Customer Information */}
              {showCustomerForm && (
                <div className="space-y-4">
                  <h4 className="font-medium text-lg">Your Information</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="Your full name"
                        value={formData.customerName}
                        onChange={(e) => handleInputChange('customerName', e.target.value)}
                        data-testid="customer-name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Phone Number
                      </label>
                      <Input
                        type="tel"
                        placeholder="Your phone number"
                        value={formData.customerPhone}
                        onChange={(e) => handleInputChange('customerPhone', e.target.value)}
                        data-testid="customer-phone"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="email"
                      placeholder="your.email@example.com"
                      value={formData.customerEmail}
                      onChange={(e) => handleInputChange('customerEmail', e.target.value)}
                      data-testid="customer-email"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Special Requests (Optional)
                    </label>
                    <Textarea
                      placeholder="Any special requests or notes..."
                      rows={3}
                      value={formData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      data-testid="customer-notes"
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isBookingSubmitting}
                style={{ backgroundColor: theme?.colors?.primary }}
                data-testid="booking-submit"
              >
                {isBookingSubmitting ? (
                  <>
                    <div className="animate-spin h-4 w-4 mr-2 border-2 border-white border-t-transparent rounded-full" />
                    Sending Request...
                  </>
                ) : (
                  <>
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    Request Appointment
                  </>
                )}
              </Button>

              {/* Contact Info */}
              {bookingData.salon?.phone && (
                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Prefer to call? Contact us at{" "}
                    <a
                      href={`tel:${bookingData.salon.phone}`}
                      className="font-medium hover:underline"
                      style={{ color: theme?.colors?.primary }}
                      data-testid="phone-link"
                    >
                      {bookingData.salon.phone}
                    </a>
                  </p>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}