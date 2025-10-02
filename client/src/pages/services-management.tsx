import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Scissors,
  Plus,
  Search,
  Edit,
  Trash2,
  Clock,
  DollarSign,
  Tag,
  Star,
  MoreVertical,
  Eye,
  EyeOff,
  Filter,
  Grid3X3,
  List,
  CheckCircle,
  Circle,
} from "lucide-react";

interface Service {
  id: string;
  salonId: string;
  name: string;
  description?: string;
  duration: number;
  price: string;
  category?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const serviceSchema = z.object({
  name: z.string().min(1, "Service name is required"),
  description: z.string().optional(),
  duration: z.number().min(1, "Duration must be at least 1 minute"),
  price: z.number().min(0, "Price must be positive"),
  category: z.string().optional(),
});

type ServiceFormData = z.infer<typeof serviceSchema>;

const serviceCategories = [
  "Hair Styling",
  "Hair Coloring", 
  "Hair Treatments",
  "Manicure & Pedicure",
  "Facial Treatments",
  "Massage Therapy",
  "Makeup Services",
  "Eyebrow & Lash Services",
  "Skin Care",
  "Body Treatments",
  "Other"
];

export default function ServicesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showAddService, setShowAddService] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showInactive, setShowInactive] = useState(false);
  const { toast } = useToast();

  // Get current user's salon ID for API calls
  const { data: currentUser } = useQuery<{ salonId?: string }>({
    queryKey: ['/api/auth/user'],
  });

  const salonId = currentUser?.salonId;

  const { data: services, isLoading } = useQuery<Service[]>({
    queryKey: [`/api/salons/${salonId}/services`],
    enabled: !!salonId,
  });

  const serviceForm = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: "",
      description: "",
      duration: 60,
      price: 0,
      category: undefined,
    },
    mode: "onChange", // Validate on change to show errors immediately
  });

  const addServiceMutation = useMutation({
    mutationFn: async (data: ServiceFormData) => {
      console.log('[MUTATION FN] Called with:', data);
      console.log('[MUTATION FN] Salon ID:', salonId);
      
      if (!salonId) {
        throw new Error('Salon ID is not available. Please refresh the page.');
      }
      
      // Convert price to string for backend (database uses decimal/string type)
      const requestData = {
        ...data,
        price: data.price.toString(),
      };
      
      const result = await apiRequest(`/api/salons/${salonId}/services`, {
        method: "POST",
        body: JSON.stringify(requestData),
      });
      console.log('[MUTATION FN] Result:', result);
      return result;
    },
    onSuccess: () => {
      console.log('[MUTATION] onSuccess');
      toast({
        title: "Service Added! ✨",
        description: "New service has been successfully added to your salon.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/services`] });
      setShowAddService(false);
      serviceForm.reset();
    },
    onError: (error: Error) => {
      console.error('[MUTATION] onError:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add service",
        variant: "destructive",
      });
    },
  });

  const updateServiceMutation = useMutation({
    mutationFn: async (data: ServiceFormData) => {
      if (!salonId) {
        throw new Error('Salon ID is not available. Please refresh the page.');
      }
      if (!editingService?.id) {
        throw new Error('Service ID is missing.');
      }
      
      // Convert price to string for backend (database uses decimal/string type)
      const requestData = {
        ...data,
        price: data.price.toString(),
      };
      
      const result = await apiRequest(`/api/salons/${salonId}/services/${editingService.id}`, {
        method: "PUT",
        body: JSON.stringify(requestData),
      });
      return result;
    },
    onSuccess: () => {
      toast({
        title: "Service Updated",
        description: "Service details have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/services`] });
      setEditingService(null);
      serviceForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update service",
        variant: "destructive",
      });
    },
  });

  const deleteServiceMutation = useMutation({
    mutationFn: async (serviceId: string) => {
      const result = await apiRequest(`/api/salons/${salonId}/services/${serviceId}`, {
        method: "DELETE",
      });
      return result;
    },
    onSuccess: () => {
      toast({
        title: "Service Removed",
        description: "Service has been removed from your salon.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/services`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove service",
        variant: "destructive",
      });
    },
  });

  const filteredServices = services?.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         service.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || service.category === categoryFilter;
    const matchesStatus = showInactive || service.isActive;
    return matchesSearch && matchesCategory && matchesStatus;
  }) || [];

  const activeServices = filteredServices.filter(s => s.isActive);
  const inactiveServices = filteredServices.filter(s => !s.isActive);

  const formatPrice = (price: string) => {
    return `£${parseFloat(price).toFixed(2)}`;
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
  };

  const onSubmit = (data: ServiceFormData) => {
    console.log('[ON SUBMIT] Called with data:', data);
    console.log('[ON SUBMIT] Editing service?:', !!editingService);
    console.log('[ON SUBMIT] Salon ID:', salonId);
    console.log('[ON SUBMIT] Current User:', currentUser);
    
    if (!salonId) {
      toast({
        title: "Error",
        description: "Salon information is not available. Please refresh the page.",
        variant: "destructive",
      });
      return;
    }
    
    if (editingService) {
      console.log('[ON SUBMIT] Calling update mutation');
      updateServiceMutation.mutate(data);
    } else {
      console.log('[ON SUBMIT] Calling add mutation');
      addServiceMutation.mutate(data);
    }
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    serviceForm.reset({
      name: service.name,
      description: service.description || "",
      duration: service.duration,
      price: parseFloat(service.price),
      category: service.category || "",
    });
    setShowAddService(true);
  };

  const handleCloseDialog = () => {
    setShowAddService(false);
    setEditingService(null);
    serviceForm.reset();
    // Reset mutation states so button text returns to normal
    addServiceMutation.reset();
    updateServiceMutation.reset();
  };

  if (!salonId) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading salon information...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-services-title">
              Services Management
            </h1>
            <p className="text-muted-foreground">
              Manage your salon services, pricing, and availability for customer bookings.
            </p>
          </div>
          
          <Button
            onClick={() => setShowAddService(true)}
            data-testid="button-add-service"
            className="transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Service
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search services..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search-services"
            />
          </div>
          
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {serviceCategories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Scissors className="h-4 w-4" />
              <span>{filteredServices.length} Services</span>
            </div>
          </div>
        </div>

        {/* Services Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-6">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2 mb-4" />
                <Skeleton className="h-16 w-full" />
              </Card>
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <Card className="p-12 text-center">
            <Scissors className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Services Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || categoryFilter !== "all" 
                ? "No services match your search criteria." 
                : "Start by adding services for your customers to book."}
            </p>
            {!searchTerm && categoryFilter === "all" && (
              <Button onClick={() => setShowAddService(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Service
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <Card key={service.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-1" data-testid={`text-service-name-${service.id}`}>
                        {service.name}
                      </h3>
                      {service.category && (
                        <Badge variant="secondary" className="text-xs mb-2">
                          {service.category}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(service)}
                      data-testid={`button-edit-service-${service.id}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>

                  {service.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {service.description}
                    </p>
                  )}

                  {/* Service Details */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Price</span>
                      </div>
                      <span className="font-semibold text-primary">
                        {formatPrice(service.price)}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Duration</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {formatDuration(service.duration)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleEdit(service)}
                      data-testid={`button-edit-service-detail-${service.id}`}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteServiceMutation.mutate(service.id)}
                      disabled={deleteServiceMutation.isPending}
                      data-testid={`button-remove-service-${service.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add/Edit Service Dialog */}
        <Dialog open={showAddService} onOpenChange={() => {
          // Do nothing - prevent Dialog from auto-closing on mobile
          // Only close via explicit Cancel button or mutation success
        }}>
          <DialogContent className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>
                {editingService ? "Edit Service" : "Add New Service"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...serviceForm}>
              <form 
                onSubmit={(e) => {
                  console.log('[FORM] Submit event fired');
                  serviceForm.handleSubmit(
                    onSubmit,
                    (errors) => {
                      console.error('[FORM VALIDATION] Errors:', errors);
                      console.error('[FORM VALIDATION] Values:', serviceForm.getValues());
                    }
                  )(e);
                }}
                onInvalid={(e) => {
                  console.error('[FORM] HTML5 validation failed:', e.target);
                }}
                className="space-y-4"
              >
                <FormField
                  control={serviceForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Haircut & Blow Dry" data-testid="input-service-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={serviceForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select value={field.value || undefined} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-service-category">
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {serviceCategories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={serviceForm.control}
                    name="duration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1"
                            value={field.value || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              field.onChange(val === "" ? 0 : parseInt(val, 10));
                            }}
                            data-testid="input-service-duration"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={serviceForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price (£)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0" 
                            step="0.01"
                            value={field.value || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              field.onChange(val === "" ? 0 : parseFloat(val));
                            }}
                            data-testid="input-service-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={serviceForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Describe what this service includes..."
                          rows={3}
                          data-testid="input-service-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {Object.keys(serviceForm.formState.errors).length > 0 && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                    <p className="font-semibold mb-1">Please fix the following errors:</p>
                    <ul className="list-disc list-inside space-y-1">
                      {Object.entries(serviceForm.formState.errors).map(([field, error]) => (
                        <li key={field}>
                          <span className="capitalize">{field}</span>: {error?.message?.toString()}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={handleCloseDialog}
                    data-testid="button-cancel-service"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={addServiceMutation.isPending || updateServiceMutation.isPending}
                    onPointerDown={() => {
                      console.log('[BUTTON] PointerDown event fired');
                      console.log('[BUTTON] Form state:', serviceForm.formState);
                      console.log('[BUTTON] Form values:', serviceForm.getValues());
                      console.log('[BUTTON] Mutation pending:', addServiceMutation.isPending, updateServiceMutation.isPending);
                    }}
                    onClick={() => {
                      console.log('[BUTTON] Click event fired');
                    }}
                    data-testid="button-submit-service"
                  >
                    {addServiceMutation.isPending || updateServiceMutation.isPending ? 
                      (editingService ? "Updating..." : "Adding...") : 
                      (editingService ? "Update Service" : "Add Service")
                    }
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}