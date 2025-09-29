import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { User, Calendar, Settings, LogOut, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";

const profileSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  phone: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export function PublicSalonAccount() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const slug = params.slug;
  const { toast } = useToast();
  
  const [customer, setCustomer] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [error, setError] = useState<string>("");
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const profileForm = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
    },
  });

  const passwordForm = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Check if customer is logged in and load profile
  useEffect(() => {
    checkAuthAndLoadProfile();
  }, [slug]);

  // Load bookings when customer is authenticated
  useEffect(() => {
    if (customer) {
      loadBookings();
    }
  }, [customer, slug]);

  const checkAuthAndLoadProfile = async () => {
    if (!slug) return;
    
    try {
      const customerData = await apiRequest(`/api/salons/${slug}/auth/me`);
      
      setCustomer(customerData);
      profileForm.reset({
        firstName: customerData.firstName || "",
        lastName: customerData.lastName || "",
        phone: customerData.phone || "",
      });
    } catch (error: any) {
      console.error("Auth check error:", error);
      if (error.message?.includes('401')) {
        // Not authenticated, redirect to login
        setLocation(`/site/${slug}/login`);
        return;
      } else {
        setError("Failed to load profile");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadBookings = async () => {
    if (!slug) return;
    
    setIsLoadingBookings(true);
    try {
      const bookingsData = await apiRequest(`/api/salons/${slug}/auth/bookings`);
      setBookings(bookingsData);
    } catch (error) {
      console.error("Error loading bookings:", error);
      toast({
        title: "Error",
        description: "Failed to load your bookings",
        variant: "destructive",
      });
    } finally {
      setIsLoadingBookings(false);
    }
  };

  const handleUpdateProfile = async (data: ProfileFormData) => {
    if (!slug) return;
    
    setIsUpdatingProfile(true);
    setError("");

    try {
      const result = await apiRequest(`/api/salons/${slug}/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      setCustomer(result.customer);
      toast({
        title: "Profile updated!",
        description: "Your profile information has been saved.",
      });
    } catch (err) {
      console.error("Profile update error:", err);
      setError("Network error. Please try again.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (data: PasswordFormData) => {
    if (!slug) return;
    
    setIsChangingPassword(true);
    setError("");

    try {
      const response = await apiRequest(`/api/salons/${slug}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        passwordForm.reset();
        toast({
          title: "Password changed!",
          description: "Your password has been updated successfully.",
        });
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Failed to change password");
      }
    } catch (err) {
      console.error("Password change error:", err);
      setError("Network error. Please try again.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (!slug) return;
    
    try {
      await apiRequest(`/api/salons/${slug}/auth/logout`, {
        method: "POST",
      });
      
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      
      setLocation(`/site/${slug}`);
    } catch (err) {
      console.error("Logout error:", err);
      // Even if logout fails, redirect to home
      setLocation(`/site/${slug}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Please log in to access your account
            </p>
            <Link href={`/site/${slug}/login`}>
              <Button>Sign In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back to salon link */}
        <div className="flex items-center justify-between">
          <Link href={`/site/${slug}`} className="flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to salon
          </Link>
          <Button variant="outline" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Welcome header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100" data-testid="welcome-title">
            Welcome, {customer.firstName}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage your account and view your booking history
          </p>
        </div>

        {error && (
          <Alert variant="destructive" data-testid="error-alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile" data-testid="tab-profile">
              <User className="w-4 h-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="bookings" data-testid="tab-bookings">
              <Calendar className="w-4 h-4 mr-2" />
              Bookings
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card data-testid="profile-card">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                  Update your personal information and contact details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...profileForm}>
                  <form onSubmit={profileForm.handleSubmit(handleUpdateProfile)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={profileForm.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                data-testid="input-firstName"
                                disabled={isUpdatingProfile}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={profileForm.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                data-testid="input-lastName"
                                disabled={isUpdatingProfile}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={profileForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="tel"
                              data-testid="input-phone"
                              disabled={isUpdatingProfile}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="pt-4">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        <strong>Email:</strong> {customer.email}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        To change your email address, please contact the salon directly.
                      </p>
                    </div>

                    <Button
                      type="submit"
                      disabled={isUpdatingProfile}
                      data-testid="button-updateProfile"
                    >
                      {isUpdatingProfile ? "Updating..." : "Update Profile"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bookings">
            <Card data-testid="bookings-card">
              <CardHeader>
                <CardTitle>Your Bookings</CardTitle>
                <CardDescription>
                  View your appointment history and upcoming bookings
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingBookings ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 dark:text-gray-400">Loading your bookings...</p>
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      No bookings found
                    </p>
                    <Link href={`/site/${slug}/booking`}>
                      <Button data-testid="button-bookNow">
                        Book Your First Appointment
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4" data-testid="bookings-list">
                    {bookings.map((booking) => {
                      const appointmentDate = new Date(booking.appointmentDate);
                      const isPast = appointmentDate < new Date();
                      const statusColors = {
                        confirmed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
                        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
                        completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
                        cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
                      };
                      
                      return (
                        <div
                          key={booking.id}
                          className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                          data-testid={`booking-${booking.id}`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h3 className="font-semibold text-lg" data-testid={`booking-service-${booking.id}`}>
                                {booking.service?.name || 'Service'}
                              </h3>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                with {booking.staff?.firstName} {booking.staff?.lastName}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${
                                statusColors[booking.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'
                              }`}
                              data-testid={`booking-status-${booking.id}`}
                            >
                              {booking.status}
                            </span>
                          </div>
                          
                          <div className="flex flex-col gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-gray-500" />
                              <span data-testid={`booking-date-${booking.id}`}>
                                {appointmentDate.toLocaleDateString('en-US', { 
                                  weekday: 'long', 
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">Time:</span>
                              <span data-testid={`booking-time-${booking.id}`}>
                                {appointmentDate.toLocaleTimeString('en-US', { 
                                  hour: 'numeric', 
                                  minute: '2-digit',
                                  hour12: true 
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">Duration:</span>
                              <span>{booking.duration} minutes</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">Price:</span>
                              <span className="font-semibold" data-testid={`booking-price-${booking.id}`}>
                                ${parseFloat(booking.totalPrice).toFixed(2)}
                              </span>
                            </div>
                            {booking.notes && (
                              <div className="mt-2 pt-2 border-t">
                                <p className="text-gray-600 dark:text-gray-400 text-sm">
                                  <span className="font-medium">Notes:</span> {booking.notes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card data-testid="settings-card">
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Update your password to keep your account secure
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...passwordForm}>
                  <form onSubmit={passwordForm.handleSubmit(handleChangePassword)} className="space-y-4">
                    <FormField
                      control={passwordForm.control}
                      name="currentPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                {...field}
                                type={showPasswords.current ? "text" : "password"}
                                data-testid="input-currentPassword"
                                disabled={isChangingPassword}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                                disabled={isChangingPassword}
                              >
                                {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={passwordForm.control}
                      name="newPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>New Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                {...field}
                                type={showPasswords.new ? "text" : "password"}
                                data-testid="input-newPassword"
                                disabled={isChangingPassword}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                                disabled={isChangingPassword}
                              >
                                {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={passwordForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm New Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                {...field}
                                type={showPasswords.confirm ? "text" : "password"}
                                data-testid="input-confirmPassword"
                                disabled={isChangingPassword}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                                disabled={isChangingPassword}
                              >
                                {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      disabled={isChangingPassword}
                      data-testid="button-changePassword"
                    >
                      {isChangingPassword ? "Changing Password..." : "Change Password"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}