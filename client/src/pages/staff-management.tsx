import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
import type { StaffMember as BaseStaffMember } from "@shared/schema";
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
    member.specialties.some(specialty =>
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
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-staff-title">
              Staff Management
            </h1>
            <p className="text-muted-foreground">
              Manage your salon team members, their specialties, and working schedules.
            </p>
          </div>
          
          <Button
            onClick={() => setShowAddStaff(true)}
            data-testid="button-add-staff"
            className="transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Add Staff Member
          </Button>
        </div>

        {/* Search and Stats */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search staff members or specialties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search-staff"
            />
          </div>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{filteredStaff.length} Staff Members</span>
            </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStaff.map((member) => (
              <Card key={member.id} className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                        <Users className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground" data-testid={`text-staff-name-${member.id}`}>
                          {member.user.firstName} {member.user.lastName}
                        </h3>
                        <p className="text-sm text-muted-foreground">Staff Member</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedStaff(member);
                        setShowStaffDetails(true);
                      }}
                      data-testid={`button-view-staff-${member.id}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Specialties */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Specialties</span>
                    </div>
                    {member.specialties.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {member.specialties.slice(0, 3).map((specialty, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {specialty}
                          </Badge>
                        ))}
                        {member.specialties.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{member.specialties.length - 3} more
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No specialties set</p>
                    )}
                  </div>

                  {/* Working Hours */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Schedule</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatWorkingHours(member.workingHours)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setSelectedStaff(member);
                        setShowStaffDetails(true);
                      }}
                      data-testid={`button-edit-staff-${member.id}`}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeStaffMutation.mutate(member.id)}
                      disabled={removeStaffMutation.isPending}
                      data-testid={`button-remove-staff-${member.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add Staff Dialog */}
        <Dialog open={showAddStaff} onOpenChange={setShowAddStaff}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Staff Member</DialogTitle>
            </DialogHeader>
            
            <Form {...addStaffForm}>
              <form onSubmit={addStaffForm.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={addStaffForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-staff-firstName" />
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
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-staff-lastName" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addStaffForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" data-testid="input-staff-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addStaffForm.control}
                  name="specialties"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialties (comma-separated)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="e.g. Hair Styling, Manicure, Massage"
                          data-testid="input-staff-specialties"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowAddStaff(false)}
                    data-testid="button-cancel-add-staff"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={addStaffMutation.isPending}
                    data-testid="button-submit-add-staff"
                  >
                    {addStaffMutation.isPending ? "Adding..." : "Add Staff Member"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Staff Details Dialog */}
        <Dialog open={showStaffDetails} onOpenChange={setShowStaffDetails}>
          <DialogContent className="max-w-2xl">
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
      specialties: staff.specialties.join(", "),
      isActive: staff.isActive,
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
      <DialogHeader>
        <DialogTitle className="text-xl">
          {staff.user.firstName} {staff.user.lastName}
        </DialogTitle>
        <div className="flex gap-2">
          {!isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              data-testid="button-edit-staff"
            >
              <Settings className="h-4 w-4 mr-2" />
              Edit Details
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
            >
              Cancel
            </Button>
          )}
        </div>
      </DialogHeader>
      
      <div className="space-y-6">
        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-muted p-1 rounded-lg">
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === "profile"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="tab-profile"
          >
            Profile & Specialties
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === "schedule"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="tab-schedule"
          >
            Working Hours
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "profile" && !isEditing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">First Name</label>
                <p className="mt-1 text-sm text-muted-foreground">{staff.user.firstName}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Last Name</label>
                <p className="mt-1 text-sm text-muted-foreground">{staff.user.lastName}</p>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium">Email</label>
              <p className="mt-1 text-sm text-muted-foreground">{staff.user.email}</p>
            </div>
            
            <div>
              <label className="text-sm font-medium">Specialties</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {staff.specialties.length > 0 ? (
                  staff.specialties.map((specialty, index) => (
                    <Badge key={index} variant="secondary">
                      {specialty}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No specialties set</p>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Status</label>
              <p className="mt-1 text-sm">
                <Badge variant={staff.isActive ? "default" : "secondary"}>
                  {staff.isActive ? "Active" : "Inactive"}
                </Badge>
              </p>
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
          <div className="space-y-4">
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Schedule Management</h3>
              <p className="text-muted-foreground mb-4">
                Working hours management will be available in the next update.
              </p>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Configure Schedule
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}