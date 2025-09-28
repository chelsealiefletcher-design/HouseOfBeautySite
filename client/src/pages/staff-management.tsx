import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { StaffMember as BaseStaffMember, StaffAvailability, TimeOff } from "@shared/schema";
import { timeOffSchema, staffAvailabilitySchema } from "@shared/schema";
import {
  Users,
  Plus,
  Search,
  Edit,
  Trash2,
  Clock,
  MapPin,
  Mail,
  Phone,
  Star,
  Calendar,
  Settings,
  UserPlus,
  MoreVertical,
  CheckCircle,
  AlertCircle,
  Loader2,
  Clock3,
} from "lucide-react";

// Extended StaffMember type that includes joined user data
interface StaffMember extends BaseStaffMember {
  user: {
    firstName: string;
    lastName: string;
    email: string;
    profileImageUrl?: string;
  };
}

const addStaffSchema = z.object({
  email: z.string().email("Valid email is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  specialties: z.string().optional(),
});

const workingHoursSchema = z.object({
  monday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  tuesday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  wednesday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  thursday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  friday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  saturday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
  sunday: z.object({ start: z.string(), end: z.string(), enabled: z.boolean() }).optional(),
});

export default function StaffManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [showStaffDetails, setShowStaffDetails] = useState(false);
  const { toast } = useToast();

  // Get current user's salon ID for API calls
  const { data: currentUser } = useQuery<{ salonId?: string }>({
    queryKey: ['/api/auth/user'],
  });

  const salonId = currentUser?.salonId;

  const { data: staff, isLoading } = useQuery<StaffMember[]>({
    queryKey: [`/api/salons/${salonId}/staff`],
    enabled: !!salonId,
  });

  const addStaffForm = useForm({
    resolver: zodResolver(addStaffSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      specialties: "",
    },
  });

  const addStaffMutation = useMutation({
    mutationFn: async (data: z.infer<typeof addStaffSchema>) => {
      const response = await apiRequest(`/api/salons/${salonId}/staff`, {
        method: "POST",
        body: JSON.stringify({
          ...data,
          specialties: data.specialties ? data.specialties.split(",").map(s => s.trim()) : [],
        }),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff Member Added! 👥",
        description: "New team member has been successfully added to your salon.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff`] });
      setShowAddStaff(false);
      addStaffForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add staff member",
        variant: "destructive",
      });
    },
  });

  const removeStaffMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const response = await apiRequest(`/api/salons/${salonId}/staff/${staffId}`, {
        method: "DELETE",
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff Member Removed",
        description: "Staff member has been removed from your salon.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff`] });
      setShowStaffDetails(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove staff member",
        variant: "destructive",
      });
    },
  });

  const filteredStaff = staff?.filter(member =>
    `${member.user.firstName} ${member.user.lastName}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase()) ||
    (member.specialties || []).some(specialty =>
      specialty.toLowerCase().includes(searchTerm.toLowerCase())
    )
  ) || [];

  const formatWorkingHours = (workingHours: Record<string, any>) => {
    if (!workingHours || Object.keys(workingHours).length === 0) {
      return "Not set";
    }

    const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
    const enabledDays = days.filter(day => workingHours[day]?.enabled);
    
    if (enabledDays.length === 0) return "Not available";
    if (enabledDays.length === 7) return "Monday - Sunday";
    if (enabledDays.length === 5 && !workingHours.saturday?.enabled && !workingHours.sunday?.enabled) {
      return "Monday - Friday";
    }
    
    return enabledDays.map(day => day.charAt(0).toUpperCase() + day.slice(1, 3)).join(", ");
  };

  const onSubmit = (data: z.infer<typeof addStaffSchema>) => {
    addStaffMutation.mutate(data);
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
      <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between bg-gradient-to-r from-primary/5 via-primary/3 to-accent/5 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-primary/10">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent leading-tight" data-testid="text-staff-title">
              Staff Management
            </h1>
            <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
              Manage your salon team members, their specialties, and working schedules.
            </p>
          </div>
          
          <div className="flex justify-center lg:justify-end">
            <Button
              onClick={() => setShowAddStaff(true)}
              size="lg"
              data-testid="button-add-staff"
              className="shadow-lg hover:shadow-xl transition-all duration-200 w-full max-w-xs sm:w-auto"
            >
              <UserPlus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              <span className="hidden sm:inline">Add Staff Member</span>
              <span className="sm:hidden">Add Staff</span>
            </Button>
          </div>
        </div>

        {/* Search and Stats */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search staff members or specialties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-11 sm:h-10"
              aria-label="Search staff members by name or specialties"
              data-testid="input-search-staff"
            />
          </div>
          
          <div className="flex items-center justify-between text-sm text-muted-foreground bg-accent/20 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="font-medium">{filteredStaff.length} Staff {filteredStaff.length === 1 ? 'Member' : 'Members'}</span>
            </div>
            {searchTerm && (
              <Badge variant="outline" className="text-xs">
                Filtered
              </Badge>
            )}
          </div>
        </div>

        {/* Staff Grid */}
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
        ) : filteredStaff.length === 0 ? (
          <Card className="p-12 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Staff Members</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "No staff members match your search." : "Start building your team by adding staff members."}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddStaff(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Your First Staff Member
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredStaff.map((member) => (
              <Card key={member.id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.01] bg-gradient-to-br from-card to-card/80 border border-border/50">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                        <Users className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-foreground text-sm sm:text-base truncate" data-testid={`text-staff-name-${member.id}`}>
                          {member.user.firstName} {member.user.lastName}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">Staff Member</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedStaff(member);
                        setShowStaffDetails(true);
                      }}
                      className="h-8 w-8 p-0 hover:bg-accent/80 flex-shrink-0"
                      aria-label={`View details for ${member.user.firstName} ${member.user.lastName}`}
                      data-testid={`button-view-staff-${member.id}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Specialties */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-1 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                        <Star className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                      </div>
                      <span className="text-sm font-semibold text-foreground">Specialties</span>
                    </div>
                    {(member.specialties || []).length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {(member.specialties || []).slice(0, 3).map((specialty, index) => (
                          <Badge key={index} variant="secondary" className="text-xs bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                            {specialty}
                          </Badge>
                        ))}
                        {(member.specialties || []).length > 3 && (
                          <Badge variant="outline" className="text-xs border-primary/20 text-primary">
                            +{(member.specialties || []).length - 3} more
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No specialties set</p>
                    )}
                  </div>

                  {/* Working Hours */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Schedule</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatWorkingHours(member.workingHours as Record<string, any> || {})}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-9"
                      onClick={() => {
                        setSelectedStaff(member);
                        setShowStaffDetails(true);
                      }}
                      data-testid={`button-edit-staff-${member.id}`}
                    >
                      <Edit className="h-4 w-4 mr-1.5" />
                      <span className="hidden sm:inline">Edit</span>
                      <span className="sm:hidden">Edit</span>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 px-3"
                          disabled={removeStaffMutation.isPending}
                          aria-label={`Remove ${member.user.firstName} ${member.user.lastName} from staff`}
                          data-testid={`button-remove-staff-${member.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove Staff Member?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove {member.user.firstName} {member.user.lastName} from your staff? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel data-testid={`button-cancel-remove-${member.id}`}>Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => removeStaffMutation.mutate(member.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            data-testid={`button-confirm-remove-${member.id}`}
                          >
                            Remove Staff
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add Staff Dialog */}
        <Dialog open={showAddStaff} onOpenChange={setShowAddStaff}>
          <DialogContent className="max-w-md mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-2">
              <DialogTitle className="text-lg sm:text-xl font-semibold">Add New Staff Member</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Add a new team member to your salon. They'll receive an invitation to join.
              </p>
            </DialogHeader>
            
            <Form {...addStaffForm}>
              <form onSubmit={addStaffForm.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={addStaffForm.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">First Name *</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-11" data-testid="input-staff-firstName" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={addStaffForm.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Last Name *</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-11" data-testid="input-staff-lastName" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                
                <FormField
                  control={addStaffForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Email Address *</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" className="h-11" placeholder="staff@yoursalon.com" data-testid="input-staff-email" />
                      </FormControl>
                      <FormDescription className="text-xs text-muted-foreground">
                        They'll receive an invitation at this email address
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addStaffForm.control}
                  name="specialties"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Specialties</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          className="h-11"
                          placeholder="e.g. Hair Styling, Manicure, Massage"
                          data-testid="input-staff-specialties"
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-muted-foreground">
                        Enter specialties separated by commas (optional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-11"
                    onClick={() => setShowAddStaff(false)}
                    data-testid="button-cancel-add-staff"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 h-11 shadow-lg"
                    disabled={addStaffMutation.isPending}
                    data-testid="button-submit-add-staff"
                  >
                    {addStaffMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground mr-2"></div>
                        Adding...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add Staff Member
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Staff Details Dialog */}
        <Dialog open={showStaffDetails} onOpenChange={setShowStaffDetails}>
          <DialogContent className="max-w-4xl mx-4 sm:mx-auto max-h-[95vh] overflow-y-auto">
            {selectedStaff && (
              <StaffDetailsModal 
                staff={selectedStaff} 
                salonId={salonId}
                onClose={() => setShowStaffDetails(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}

// Staff Details Modal Component
function StaffDetailsModal({ 
  staff, 
  salonId, 
  onClose 
}: { 
  staff: StaffMember; 
  salonId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"profile" | "schedule">("profile");
  const [isEditing, setIsEditing] = useState(false);

  const editStaffSchema = z.object({
    specialties: z.string(),
    isActive: z.boolean(),
  });

  const editForm = useForm({
    resolver: zodResolver(editStaffSchema),
    defaultValues: {
      specialties: (staff.specialties || []).join(", "),
      isActive: staff.isActive ?? true,
    },
  });

  const updateStaffMutation = useMutation({
    mutationFn: async (data: z.infer<typeof editStaffSchema>) => {
      const response = await apiRequest(`/api/salons/${salonId}/staff/${staff.id}`, {
        method: "PUT",
        body: JSON.stringify({
          specialties: data.specialties ? data.specialties.split(",").map(s => s.trim()) : [],
          isActive: data.isActive,
        }),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff Updated! ✅",
        description: "Staff member details have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff`] });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update staff member",
        variant: "destructive",
      });
    },
  });

  return (
    <>
      <DialogHeader className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl flex items-center justify-center">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-semibold">
                {staff.user.firstName} {staff.user.lastName}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                Staff Member • {staff.user.email}
              </p>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            {!isEditing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                data-testid="button-edit-staff"
                className="h-9"
              >
                <Settings className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Edit Details</span>
                <span className="sm:hidden">Edit</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  editForm.reset();
                }}
                data-testid="button-cancel-edit-staff"
                className="h-9"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </DialogHeader>
      
      <div className="space-y-4 sm:space-y-6 pt-4">
        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-muted p-1 rounded-lg">
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex-1 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
              activeTab === "profile"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="tab-profile"
          >
            <span className="hidden sm:inline">Profile & Specialties</span>
            <span className="sm:hidden">Profile</span>
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`flex-1 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
              activeTab === "schedule"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="tab-schedule"
          >
            <span className="hidden sm:inline">Working Hours</span>
            <span className="sm:hidden">Schedule</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "profile" && !isEditing && (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-foreground">First Name</label>
                <p className="text-sm text-muted-foreground bg-accent/50 rounded-md p-2">{staff.user.firstName}</p>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-foreground">Last Name</label>
                <p className="text-sm text-muted-foreground bg-accent/50 rounded-md p-2">{staff.user.lastName}</p>
              </div>
            </div>
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground">Email Address</label>
              <p className="text-sm text-muted-foreground bg-accent/50 rounded-md p-2">{staff.user.email}</p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Specialties</label>
              <div className="flex flex-wrap gap-2">
                {(staff.specialties || []).length > 0 ? (
                  (staff.specialties || []).map((specialty, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {specialty}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic bg-accent/30 rounded-md p-3">No specialties set</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Status</label>
              <div>
                <Badge variant={staff.isActive ? "default" : "secondary"} className="text-xs">
                  {staff.isActive ? "✅ Active" : "⏸️ Inactive"}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {activeTab === "profile" && isEditing && (
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit((data) => updateStaffMutation.mutate(data))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">First Name</label>
                  <p className="mt-1 text-sm">{staff.user.firstName}</p>
                  <p className="text-xs text-muted-foreground">Contact admin to change</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Last Name</label>
                  <p className="mt-1 text-sm">{staff.user.lastName}</p>
                  <p className="text-xs text-muted-foreground">Contact admin to change</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Email</label>
                <p className="mt-1 text-sm">{staff.user.email}</p>
                <p className="text-xs text-muted-foreground">Contact admin to change</p>
              </div>
              
              <FormField
                control={editForm.control}
                name="specialties"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Specialties (comma-separated)</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="e.g. Hair Styling, Manicure, Massage"
                        data-testid="input-edit-staff-specialties"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Active Status</FormLabel>
                      <FormDescription>
                        Active staff members can accept bookings and appear in the public roster.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-staff-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setIsEditing(false);
                    editForm.reset();
                  }}
                  data-testid="button-cancel-edit"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={updateStaffMutation.isPending}
                  data-testid="button-save-staff"
                >
                  {updateStaffMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        )}

        {activeTab === "schedule" && (
          <StaffAvailabilityManager
            staffId={staff.id}
            salonId={salonId}
            staffName={`${staff.user.firstName} ${staff.user.lastName}`}
          />
        )}
      </div>
    </>
  );
}

// Staff Availability Manager Component
function StaffAvailabilityManager({ 
  staffId, 
  salonId, 
  staffName 
}: { 
  staffId: string; 
  salonId: string;
  staffName: string;
}) {
  const { toast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState<"hours" | "breaks" | "timeoff">("hours");
  const [showTimeOffDialog, setShowTimeOffDialog] = useState(false);
  
  // Local state for optimistic updates and debouncing
  const [localAvailability, setLocalAvailability] = useState<StaffAvailability | null>(null);
  const [debouncedUpdate, setDebouncedUpdate] = useState<NodeJS.Timeout | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle');

  // Fetch staff availability
  const { data: availability, isLoading: isLoadingAvailability } = useQuery<StaffAvailability>({
    queryKey: [`/api/salons/${salonId}/staff/${staffId}/availability`],
  });

  // Fetch salon scheduling for comparison
  const { data: salonScheduling } = useQuery({
    queryKey: [`/api/salons/${salonId}/scheduling`],
  });

  // Sync server data with local state
  useEffect(() => {
    if (availability && !localAvailability) {
      setLocalAvailability(availability);
    }
  }, [availability, localAvailability]);

  // Update availability mutation
  const updateAvailabilityMutation = useMutation({
    mutationFn: async (data: StaffAvailability) => {
      // Use direct fetch instead of apiRequest to handle non-JSON responses
      const response = await fetch(`/api/salons/${salonId}/staff/${staffId}/availability`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => response.statusText);
        throw new Error(`Server error ${response.status}: ${errorText}`);
      }
      
      // Handle empty or non-JSON responses
      const contentType = response.headers.get('content-type');
      if (response.status === 204 || !contentType?.includes('application/json')) {
        return null;
      }
      
      try {
        return await response.json();
      } catch (jsonError) {
        return null;
      }
    },
    onSuccess: (result) => {
      setSaveStatus('saved');
      toast({
        title: "Schedule Saved! ⏰",
        description: "Custom schedule has been saved successfully.",
      });
      
      // Invalidate cache to ensure data consistency
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff/${staffId}/availability`] });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff`] });
      
      // Update local state only if we got valid data back
      if (result) {
        setLocalAvailability(result);
      }
      
      // Clear saved status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    },
    onError: (error: Error) => {
      setSaveStatus('error');
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save custom schedule. Please try again.",
        variant: "destructive",
      });
      // Clear error status after 3 seconds
      setTimeout(() => setSaveStatus('idle'), 3000);
    },
  });

  // Debounced update function
  const scheduleUpdate = useCallback((newAvailability: StaffAvailability) => {
    // Clear existing debounce timer
    if (debouncedUpdate) {
      clearTimeout(debouncedUpdate);
    }

    // Update local state immediately for UI responsiveness
    setLocalAvailability(newAvailability);
    setSaveStatus('pending');

    // Schedule API call with debounce
    const timer = setTimeout(() => {
      setSaveStatus('saving');
      updateAvailabilityMutation.mutate(newAvailability);
      setDebouncedUpdate(null);
    }, 500); // 500ms debounce

    setDebouncedUpdate(timer);
  }, [debouncedUpdate, updateAvailabilityMutation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debouncedUpdate) {
        clearTimeout(debouncedUpdate);
      }
    };
  }, [debouncedUpdate]);

  // Add time-off mutation
  const addTimeOffMutation = useMutation({
    mutationFn: async (data: TimeOff) => {
      const response = await apiRequest(`/api/salons/${salonId}/staff/${staffId}/time-off`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Time Off Added! 📅",
        description: "Time off request has been added to the schedule.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff/${staffId}/availability`] });
      setShowTimeOffDialog(false);
      timeOffForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add time off",
        variant: "destructive",
      });
    },
  });

  // Remove time-off mutation
  const removeTimeOffMutation = useMutation({
    mutationFn: async (date: string) => {
      const response = await apiRequest(`/api/salons/${salonId}/staff/${staffId}/time-off/${date}`, {
        method: "DELETE",
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Time Off Removed",
        description: "Time off entry has been removed from the schedule.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/staff/${staffId}/availability`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove time off",
        variant: "destructive",
      });
    },
  });

  // Time off form
  const timeOffForm = useForm({
    resolver: zodResolver(timeOffSchema),
    defaultValues: {
      date: "",
      reason: "",
      allDay: true,
      startTime: "",
      endTime: "",
    },
  });

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  if (isLoadingAvailability) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const currentAvailability = localAvailability || availability || {
    usesSalonHours: true,
    workingHours: {},
    breaks: {},
    timeOff: []
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">Schedule Management</h3>
          
          {/* Save Status Indicator */}
          <div className="flex items-center gap-2">
            {saveStatus === 'pending' && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400" data-testid="status-pending">
                <Clock3 className="h-4 w-4 animate-pulse" />
                <span className="text-sm font-medium">Changes pending...</span>
              </div>
            )}
            {saveStatus === 'saving' && (
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400" data-testid="status-saving">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm font-medium">Saving schedule...</span>
              </div>
            )}
            {saveStatus === 'saved' && (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400" data-testid="status-saved">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Schedule saved!</span>
              </div>
            )}
            {saveStatus === 'error' && (
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400" data-testid="status-error">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Save failed</span>
              </div>
            )}
          </div>
        </div>
        <p className="text-muted-foreground">
          Manage {staffName}'s working hours, breaks, and time off. Changes are saved automatically.
        </p>
      </div>

      {/* Salon Hours Toggle */}
      <div className="flex items-center justify-between p-4 border rounded-lg">
        <div>
          <h4 className="font-medium">Use Salon Default Hours</h4>
          <p className="text-sm text-muted-foreground">
            Follow the salon's standard business hours instead of custom schedule
          </p>
        </div>
        <Switch
          checked={currentAvailability.usesSalonHours}
          disabled={updateAvailabilityMutation.isPending}
          onCheckedChange={(checked) => {
            const newAvailability = {
              usesSalonHours: checked,
              workingHours: currentAvailability.workingHours || {},
              breaks: currentAvailability.breaks || {},
              timeOff: currentAvailability.timeOff || []
            };
            scheduleUpdate(newAvailability);
          }}
          data-testid="toggle-salon-hours"
        />
      </div>

      {/* Sub-navigation */}
      <div className="flex space-x-1 bg-muted p-1 rounded-lg">
        <button
          onClick={() => setActiveSubTab("hours")}
          className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activeSubTab === "hours"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          data-testid="tab-working-hours"
        >
          Working Hours
        </button>
        <button
          onClick={() => setActiveSubTab("breaks")}
          className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activeSubTab === "breaks"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          data-testid="tab-breaks"
        >
          Breaks
        </button>
        <button
          onClick={() => setActiveSubTab("timeoff")}
          className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activeSubTab === "timeoff"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          data-testid="tab-time-off"
        >
          Time Off
        </button>
      </div>

      {/* Working Hours Tab */}
      {activeSubTab === "hours" && (
        <div className="space-y-4">
          {currentAvailability.usesSalonHours ? (
            <div className="text-center py-8 bg-muted/30 rounded-lg">
              <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground">
                This staff member follows the salon's default business hours.
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Toggle off "Use Salon Default Hours" to set custom working hours.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h4 className="text-xl font-semibold">Custom Working Hours</h4>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  {/* Legend */}
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-200 dark:bg-green-800 rounded-full"></div>
                      <span>Working day</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                      <span>Day off</span>
                    </div>
                  </div>
                  
                  {/* Quick schedule templates */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const standardSchedule = {
                          "1": [{ open: "09:00", close: "17:00" }], // Monday
                          "2": [{ open: "09:00", close: "17:00" }], // Tuesday
                          "3": [{ open: "09:00", close: "17:00" }], // Wednesday
                          "4": [{ open: "09:00", close: "17:00" }], // Thursday
                          "5": [{ open: "09:00", close: "17:00" }], // Friday
                          "0": [], // Sunday
                          "6": [], // Saturday
                        };
                        scheduleUpdate({
                          ...currentAvailability,
                          workingHours: standardSchedule,
                        });
                      }}
                      className="text-xs px-3 py-1.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-md hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                      data-testid="preset-weekdays"
                    >
                      Mon-Fri 9-5
                    </button>
                    <button
                      onClick={() => {
                        const fullSchedule = {};
                        for (let i = 0; i < 7; i++) {
                          fullSchedule[i.toString()] = [{ open: "09:00", close: "17:00" }];
                        }
                        scheduleUpdate({
                          ...currentAvailability,
                          workingHours: fullSchedule,
                        });
                      }}
                      className="text-xs px-3 py-1.5 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-md hover:bg-green-200 dark:hover:bg-green-800 transition-colors"
                      data-testid="preset-everyday"
                    >
                      Every day
                    </button>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                {dayNames.map((dayName, index) => {
                  const dayKey = index.toString();
                  const daySlots = currentAvailability.workingHours?.[dayKey] || [];
                  const isWorking = daySlots.length > 0;
                  
                  return (
                    <div key={dayKey} className={`p-4 border rounded-xl transition-all duration-200 hover:shadow-sm ${isWorking ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-900/50'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center justify-between sm:justify-start">
                          <div className="flex items-center space-x-4">
                            <Switch
                              checked={isWorking}
                              onCheckedChange={(checked) => {
                                const newWorkingHours = { ...currentAvailability.workingHours };
                                if (checked) {
                                  newWorkingHours[dayKey] = [{ open: "09:00", close: "17:00" }];
                                } else {
                                  newWorkingHours[dayKey] = [];
                                }
                                scheduleUpdate({
                                  ...currentAvailability,
                                  workingHours: newWorkingHours,
                                });
                              }}
                              data-testid={`toggle-day-${dayKey}`}
                            />
                            <div>
                              <span className="font-semibold text-lg">{dayName}</span>
                              {!isWorking && (
                                <p className="text-sm text-muted-foreground">Not working</p>
                              )}
                            </div>
                          </div>
                          
                          {/* Desktop quick presets */}
                          {isWorking && (
                            <div className="hidden sm:flex gap-2 ml-auto mr-4">
                              <button
                                onClick={() => {
                                  const newWorkingHours = { ...currentAvailability.workingHours };
                                  newWorkingHours[dayKey] = [{ open: "09:00", close: "17:00" }];
                                  scheduleUpdate({
                                    ...currentAvailability,
                                    workingHours: newWorkingHours,
                                  });
                                }}
                                className="text-xs px-3 py-1.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-md hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                                data-testid={`preset-9to5-${dayKey}`}
                              >
                                9 AM - 5 PM
                              </button>
                              <button
                                onClick={() => {
                                  const newWorkingHours = { ...currentAvailability.workingHours };
                                  newWorkingHours[dayKey] = [{ open: "08:00", close: "18:00" }];
                                  scheduleUpdate({
                                    ...currentAvailability,
                                    workingHours: newWorkingHours,
                                  });
                                }}
                                className="text-xs px-3 py-1.5 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-md hover:bg-green-200 dark:hover:bg-green-800 transition-colors"
                                data-testid={`preset-8to6-${dayKey}`}
                              >
                                8 AM - 6 PM
                              </button>
                            </div>
                          )}
                        </div>
                        
                        {isWorking && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
                            {/* Mobile: Stack vertically, Desktop: Horizontal layout */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-3">
                              <div className="flex items-center space-x-2 bg-background rounded-lg px-3 py-2 border shadow-sm hover:shadow-md transition-shadow">
                                <div className="text-sm font-medium text-muted-foreground">Start</div>
                                <Input
                                  type="time"
                                  value={daySlots[0]?.open || "09:00"}
                                  onChange={(e) => {
                                    const newWorkingHours = { ...currentAvailability.workingHours };
                                    newWorkingHours[dayKey] = [{ 
                                      open: e.target.value, 
                                      close: daySlots[0]?.close || "17:00" 
                                    }];
                                    scheduleUpdate({
                                      ...currentAvailability,
                                      workingHours: newWorkingHours,
                                    });
                                  }}
                                  className="w-28 sm:w-32 border-0 bg-transparent focus:ring-0 text-center font-mono text-base sm:text-lg"
                                  data-testid={`input-open-${dayKey}`}
                                  step="900" // 15 minute increments
                                />
                              </div>
                              
                              <div className="hidden sm:block text-muted-foreground font-medium">→</div>
                              <div className="sm:hidden text-xs text-muted-foreground text-center">to</div>
                              
                              <div className="flex items-center space-x-2 bg-background rounded-lg px-3 py-2 border shadow-sm hover:shadow-md transition-shadow">
                                <div className="text-sm font-medium text-muted-foreground">End</div>
                                <Input
                                  type="time"
                                  value={daySlots[0]?.close || "17:00"}
                                  onChange={(e) => {
                                    const newWorkingHours = { ...currentAvailability.workingHours };
                                    newWorkingHours[dayKey] = [{ 
                                      open: daySlots[0]?.open || "09:00", 
                                      close: e.target.value 
                                    }];
                                    scheduleUpdate({
                                      ...currentAvailability,
                                      workingHours: newWorkingHours,
                                    });
                                  }}
                                  className="w-28 sm:w-32 border-0 bg-transparent focus:ring-0 text-center font-mono text-base sm:text-lg"
                                  data-testid={`input-close-${dayKey}`}
                                  step="900" // 15 minute increments
                                />
                              </div>
                            </div>
                            
                            {/* Duration display */}
                            <div className="flex items-center justify-between sm:justify-start mt-2 sm:mt-0">
                              <div className="text-sm text-muted-foreground bg-muted rounded-md px-3 py-1.5 font-medium">
                                {(() => {
                                  const start = daySlots[0]?.open || "09:00";
                                  const end = daySlots[0]?.close || "17:00";
                                  const [startHour, startMin] = start.split(':').map(Number);
                                  const [endHour, endMin] = end.split(':').map(Number);
                                  const totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
                                  const hours = Math.floor(totalMinutes / 60);
                                  const minutes = totalMinutes % 60;
                                  return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
                                })()} 
                              </div>
                              
                              {/* Quick preset buttons for mobile */}
                              <div className="flex sm:hidden gap-1 ml-2">
                                <button
                                  onClick={() => {
                                    const newWorkingHours = { ...currentAvailability.workingHours };
                                    newWorkingHours[dayKey] = [{ open: "09:00", close: "17:00" }];
                                    scheduleUpdate({
                                      ...currentAvailability,
                                      workingHours: newWorkingHours,
                                    });
                                  }}
                                  className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded"
                                  data-testid={`preset-9to5-${dayKey}`}
                                >
                                  9-5
                                </button>
                                <button
                                  onClick={() => {
                                    const newWorkingHours = { ...currentAvailability.workingHours };
                                    newWorkingHours[dayKey] = [{ open: "08:00", close: "18:00" }];
                                    scheduleUpdate({
                                      ...currentAvailability,
                                      workingHours: newWorkingHours,
                                    });
                                  }}
                                  className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded"
                                  data-testid={`preset-8to6-${dayKey}`}
                                >
                                  8-6
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Breaks Tab */}
      {activeSubTab === "breaks" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Regular Breaks</h4>
          </div>
          
          <div className="text-center py-8 bg-muted/30 rounded-lg">
            <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">
              Break management will be enhanced in the next update.
            </p>
            <p className="text-sm text-muted-foreground">
              For now, breaks can be managed through time-off entries.
            </p>
          </div>
        </div>
      )}

      {/* Time Off Tab */}
      {activeSubTab === "timeoff" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Time Off & Absences</h4>
            <Button
              onClick={() => setShowTimeOffDialog(true)}
              size="sm"
              data-testid="button-add-time-off"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Time Off
            </Button>
          </div>

          {(currentAvailability.timeOff || []).length === 0 ? (
            <div className="text-center py-8 bg-muted/30 rounded-lg">
              <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground">No time off scheduled</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(currentAvailability.timeOff || []).map((timeOff, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{timeOff.date}</p>
                    {timeOff.reason && <p className="text-sm text-muted-foreground">{timeOff.reason}</p>}
                    {!timeOff.allDay && (
                      <p className="text-sm text-muted-foreground">
                        {timeOff.startTime} - {timeOff.endTime}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTimeOffMutation.mutate(timeOff.date)}
                    data-testid={`button-remove-time-off-${timeOff.date}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Time Off Dialog */}
      <Dialog open={showTimeOffDialog} onOpenChange={setShowTimeOffDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Time Off</DialogTitle>
            <DialogDescription>
              Schedule time off for {staffName}. This will block bookings during the specified period.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...timeOffForm}>
            <form onSubmit={timeOffForm.handleSubmit((data) => addTimeOffMutation.mutate(data))} className="space-y-4">
              <FormField
                control={timeOffForm.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input {...field} type="date" data-testid="input-time-off-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={timeOffForm.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason (optional)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Vacation, Sick leave" data-testid="input-time-off-reason" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={timeOffForm.control}
                name="allDay"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>All Day</FormLabel>
                      <FormDescription>
                        Toggle off to set specific hours
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="toggle-all-day"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {!timeOffForm.watch("allDay") && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={timeOffForm.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Time</FormLabel>
                        <FormControl>
                          <Input {...field} type="time" data-testid="input-start-time" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={timeOffForm.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End Time</FormLabel>
                        <FormControl>
                          <Input {...field} type="time" data-testid="input-end-time" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowTimeOffDialog(false)}
                  data-testid="button-cancel-time-off"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={addTimeOffMutation.isPending}
                  data-testid="button-save-time-off"
                >
                  {addTimeOffMutation.isPending ? "Adding..." : "Add Time Off"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}