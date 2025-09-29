import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Clock, User, Mail, Phone, CreditCard, Plus, Search } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Customer, Service, StaffMember } from "@shared/schema";

interface BookingFormProps {
  salonId: string;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

const bookingFormSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  serviceId: z.string().min(1, "Service is required"),
  staffMemberId: z.string().optional(),
  appointmentDate: z.date({
    required_error: "Appointment date is required",
  }),
  appointmentTime: z.string().min(1, "Appointment time is required"),
  notes: z.string().optional(),
});

const customerFormSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingFormSchema>;
type CustomerFormData = z.infer<typeof customerFormSchema>;

export function BookingForm({ salonId, trigger, onSuccess }: BookingFormProps) {
  const [open, setOpen] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const { toast } = useToast();
  const permissions = usePermissions();
  
  // Check permissions
  if (!permissions.canCreateBookings) {
    return null;
  }

  // Forms
  const bookingForm = useForm<BookingFormData>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      notes: "",
    },
  });

  const customerForm = useForm<CustomerFormData>({
    resolver: zodResolver(customerFormSchema),
  });

  // Fetch data
  const { data: customers = [], refetch: refetchCustomers } = useQuery({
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

  // Create customer mutation
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: CustomerFormData) => {
      return apiRequest(`/api/salons/${salonId}/customers`, {
        method: "POST",
        body: JSON.stringify(customerData),
      });
    },
    onSuccess: (newCustomer) => {
      refetchCustomers();
      bookingForm.setValue("customerId", newCustomer.id);
      setShowCustomerForm(false);
      customerForm.reset();
      toast({
        title: "Success",
        description: "Customer created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Customer creation error:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create customer",
        variant: "destructive",
      });
    },
  });

  // Create booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (bookingData: any) => {
      return apiRequest(`/api/salons/${salonId}/bookings`, {
        method: "POST",
        body: JSON.stringify(bookingData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salons", salonId, "dashboard-stats"] });
      setOpen(false);
      bookingForm.reset();
      setSelectedDate(undefined);
      setSelectedService(null);
      setCustomerSearch("");
      toast({
        title: "Success",
        description: "Booking created successfully",
      });
      onSuccess?.();
    },
    onError: (error: any) => {
      console.error("Booking creation error:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create booking",
        variant: "destructive",
      });
    },
  });

  // Filter customers based on search
  const filteredCustomers = customers.filter((customer: Customer) =>
    `${customer.firstName} ${customer.lastName} ${customer.email}`
      .toLowerCase()
      .includes(customerSearch.toLowerCase())
  );

  // Generate time slots
  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, "0");
    return [`${hour}:00`, `${hour}:30`];
  }).flat();

  const onSubmit = (data: BookingFormData) => {
    if (!selectedService) {
      toast({
        title: "Error",
        description: "Please select a service",
        variant: "destructive",
      });
      return;
    }

    // Combine date and time
    const [hours, minutes] = data.appointmentTime.split(":").map(Number);
    const appointmentDateTime = new Date(data.appointmentDate);
    appointmentDateTime.setHours(hours, minutes, 0, 0);

    const bookingData = {
      customerId: data.customerId,
      serviceId: data.serviceId,
      staffMemberId: (data.staffMemberId && data.staffMemberId !== "any") ? data.staffMemberId : staff[0]?.id || null,
      appointmentDate: appointmentDateTime.toISOString(),
      duration: selectedService.duration,
      totalPrice: selectedService.price,
      status: "pending",
      notes: data.notes || null,
    };

    createBookingMutation.mutate(bookingData);
  };

  const onCreateCustomer = (data: CustomerFormData) => {
    createCustomerMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button data-testid="button-create-booking">
            <Plus className="h-4 w-4 mr-2" />
            Create Booking
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Booking</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Main Form */}
          <div className="space-y-6">
            <Form {...bookingForm}>
              <form onSubmit={bookingForm.handleSubmit(onSubmit)} className="space-y-4">
                {/* Customer Selection */}
                <FormField
                  control={bookingForm.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                              <Input
                                placeholder="Search customers..."
                                value={customerSearch}
                                onChange={(e) => setCustomerSearch(e.target.value)}
                                className="pl-8"
                                data-testid="input-customer-search"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setShowCustomerForm(true)}
                              data-testid="button-add-customer"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          {customerSearch && (
                            <div className="border rounded-md max-h-32 overflow-y-auto">
                              {filteredCustomers.length > 0 ? (
                                filteredCustomers.map((customer: Customer) => (
                                  <div
                                    key={customer.id}
                                    className="p-2 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                    onClick={() => {
                                      field.onChange(customer.id);
                                      setCustomerSearch(`${customer.firstName} ${customer.lastName}`);
                                    }}
                                    data-testid={`customer-option-${customer.id}`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-muted-foreground" />
                                      <div>
                                        <div className="font-medium">
                                          {customer.firstName} {customer.lastName}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          {customer.email}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="p-2 text-muted-foreground">
                                  No customers found
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Service Selection */}
                <FormField
                  control={bookingForm.control}
                  name="serviceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={(value) => {
                          field.onChange(value);
                          const service = services.find((s: Service) => s.id === value);
                          setSelectedService(service || null);
                        }}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-service">
                            <SelectValue placeholder="Select a service" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {services.map((service: Service) => (
                            <SelectItem key={service.id} value={service.id}>
                              <div className="flex justify-between items-center w-full">
                                <div>
                                  <div className="font-medium">{service.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {service.duration} min • £{service.price}
                                  </div>
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Staff Selection */}
                <FormField
                  control={bookingForm.control}
                  name="staffMemberId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Staff Member</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-staff">
                            <SelectValue placeholder="Select staff member" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="any">Any Available Staff</SelectItem>
                          {staff.map((member: StaffMember) => (
                            <SelectItem key={member.id} value={member.id}>
                              {member.userId}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Date Selection */}
                <FormField
                  control={bookingForm.control}
                  name="appointmentDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Appointment Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className="w-full pl-3 text-left font-normal"
                              data-testid="button-select-date"
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={(date) => {
                              field.onChange(date);
                              setSelectedDate(date);
                            }}
                            disabled={(date) => date < new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Time Selection */}
                <FormField
                  control={bookingForm.control}
                  name="appointmentTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Appointment Time</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-time">
                            <SelectValue placeholder="Select time" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Notes */}
                <FormField
                  control={bookingForm.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any special requests or notes..."
                          {...field}
                          data-testid="textarea-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={createBookingMutation.isPending}
                  data-testid="button-submit-booking"
                >
                  {createBookingMutation.isPending ? "Creating..." : "Create Booking"}
                </Button>
              </form>
            </Form>
          </div>

          {/* Booking Summary & Customer Form */}
          <div className="space-y-6">
            {/* Booking Summary */}
            {selectedService && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Booking Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Service:</span>
                    <span className="font-medium">{selectedService.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration:</span>
                    <span>{selectedService.duration} minutes</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Price:</span>
                    <span className="font-medium">£{selectedService.price}</span>
                  </div>
                  {selectedDate && (
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>{format(selectedDate, "PPP")}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total:</span>
                    <span>£{selectedService.price}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Customer Creation Form */}
            {showCustomerForm && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Create New Customer</CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...customerForm}>
                    <form onSubmit={customerForm.handleSubmit(onCreateCustomer)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={customerForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>First Name</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-customer-firstname" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={customerForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Last Name</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-customer-lastname" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={customerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" {...field} data-testid="input-customer-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={customerForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-customer-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex gap-2">
                        <Button 
                          type="submit" 
                          disabled={createCustomerMutation.isPending}
                          data-testid="button-submit-customer"
                        >
                          {createCustomerMutation.isPending ? "Creating..." : "Create Customer"}
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowCustomerForm(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}