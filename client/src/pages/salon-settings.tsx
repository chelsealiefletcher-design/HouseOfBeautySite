import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Sidebar } from "@/components/admin/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Settings, Clock, Building2, Users } from "lucide-react";
import type { Salon, SalonSchedulingSettings } from "@shared/schema";

// Form schema that matches the actual SalonSchedulingSettings
const schedulingSettingsSchema = z.object({
  timezone: z.string().min(1, "Timezone is required"),
  leadTimeMinutes: z.number().min(0, "Lead time must be 0 or greater").max(10080, "Lead time too large"),
  bookingWindow: z.object({
    maxDaysFromNow: z.number().min(0, "Booking window must be 0 or greater").max(365, "Booking window too large"),
    minMinutesFromNow: z.number().min(0).optional(),
  }),
  buffers: z.object({
    beforeMinutes: z.number().min(0, "Buffer must be 0 or greater").max(240, "Buffer too large"),
    afterMinutes: z.number().min(0, "Buffer must be 0 or greater").max(240, "Buffer too large"),
  }),
  businessHours: z.record(
    z.string(),
    z.array(z.object({
      open: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format"),
      close: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format"),
    }))
  ),
});

type SchedulingSettingsForm = z.infer<typeof schedulingSettingsSchema>;

// Day names for the business hours grid (using day numbers as expected by schema)
const DAYS = [
  { key: '0', label: 'Sunday', name: 'sunday' },
  { key: '1', label: 'Monday', name: 'monday' },
  { key: '2', label: 'Tuesday', name: 'tuesday' },
  { key: '3', label: 'Wednesday', name: 'wednesday' },
  { key: '4', label: 'Thursday', name: 'thursday' },
  { key: '5', label: 'Friday', name: 'friday' },
  { key: '6', label: 'Saturday', name: 'saturday' },
] as const;

export default function SalonSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("scheduling");

  // Get salon data
  const { data: salon, isLoading: salonLoading } = useQuery<Salon>({
    queryKey: ["/api/salons", user?.salonId],
    enabled: !!user?.salonId,
  });

  // Get scheduling settings
  const { data: schedulingSettings, isLoading: schedulingLoading } = useQuery<SalonSchedulingSettings>({
    queryKey: ["/api/salons", user?.salonId, "scheduling"],
    enabled: !!user?.salonId,
  });

  const form = useForm<SchedulingSettingsForm>({
    resolver: zodResolver(schedulingSettingsSchema),
    defaultValues: {
      timezone: "Europe/London",
      leadTimeMinutes: 60, // Default 1 hour
      bookingWindow: {
        maxDaysFromNow: 30, // Default 30 days
        minMinutesFromNow: undefined,
      },
      buffers: {
        beforeMinutes: 0,
        afterMinutes: 15,
      },
      businessHours: {
        "0": [], // Sunday - closed
        "1": [{ open: "09:00", close: "17:00" }], // Monday
        "2": [{ open: "09:00", close: "17:00" }], // Tuesday
        "3": [{ open: "09:00", close: "17:00" }], // Wednesday
        "4": [{ open: "09:00", close: "17:00" }], // Thursday
        "5": [{ open: "09:00", close: "17:00" }], // Friday
        "6": [], // Saturday - closed
      },
    },
  });

  // Update form when scheduling settings load
  useEffect(() => {
    if (schedulingSettings) {
      form.reset(schedulingSettings);
    }
  }, [schedulingSettings, form]);

  const updateSchedulingMutation = useMutation({
    mutationFn: async (data: SchedulingSettingsForm) => {
      return apiRequest(`/api/salons/${user?.salonId}/scheduling`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Scheduling settings updated",
        description: "Your salon scheduling configuration has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/salons", user?.salonId, "scheduling"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating settings",
        description: error.message || "Failed to update scheduling settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SchedulingSettingsForm) => {
    updateSchedulingMutation.mutate(data);
  };

  if (salonLoading || schedulingLoading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar onAddSalon={() => {}} />
        <div className="flex-1 lg:ml-64 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar onAddSalon={() => {}} />
      
      <div className="flex-1 lg:ml-64">
        {/* Top Header Bar */}
        <header className="bg-card border-b border-border">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-foreground" data-testid="text-salon-settings-title">
                  Salon Settings - {salon?.name}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Configure your salon's operational settings and preferences
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <Button 
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={updateSchedulingMutation.isPending}
                  data-testid="button-save-settings"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateSchedulingMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Settings Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="scheduling" data-testid="tab-scheduling-settings">
                    <Clock className="h-4 w-4 mr-2" />
                    Scheduling
                  </TabsTrigger>
                  <TabsTrigger value="general" data-testid="tab-general-settings">
                    <Building2 className="h-4 w-4 mr-2" />
                    General
                  </TabsTrigger>
                  <TabsTrigger value="team" data-testid="tab-team-settings">
                    <Users className="h-4 w-4 mr-2" />
                    Team
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="scheduling" className="space-y-6">
                  {/* Business Hours */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Business Hours</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Set your salon's operating hours for each day of the week
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {DAYS.map((day) => {
                        const dayHours = form.watch(`businessHours.${day.key}`) || [];
                        const isOpen = dayHours.length > 0;
                        const firstSlot = dayHours[0] || { open: "09:00", close: "17:00" };
                        
                        return (
                          <div key={day.key} className="flex items-center space-x-4 p-4 border rounded-lg">
                            <div className="w-24">
                              <span className="font-medium">{day.label}</span>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={isOpen}
                                onCheckedChange={(checked) => {
                                  const currentHours = form.getValues(`businessHours.${day.key}`) || [];
                                  if (checked) {
                                    // Open the day with default hours if closed
                                    if (currentHours.length === 0) {
                                      form.setValue(`businessHours.${day.key}`, [{ open: "09:00", close: "17:00" }]);
                                    }
                                  } else {
                                    // Close the day by setting empty array
                                    form.setValue(`businessHours.${day.key}`, []);
                                  }
                                }}
                                data-testid={`switch-${day.key}-open`}
                              />
                              <span className="text-sm text-muted-foreground">
                                {isOpen ? 'Open' : 'Closed'}
                              </span>
                            </div>

                            {isOpen && (
                              <div className="flex items-center space-x-2">
                                <Input
                                  type="time"
                                  value={firstSlot.open}
                                  onChange={(e) => {
                                    const currentHours = form.getValues(`businessHours.${day.key}`) || [];
                                    const updatedHours = currentHours.length > 0 
                                      ? [{ ...currentHours[0], open: e.target.value }]
                                      : [{ open: e.target.value, close: "17:00" }];
                                    form.setValue(`businessHours.${day.key}`, updatedHours);
                                  }}
                                  className="w-32"
                                  data-testid={`input-${day.key}-open`}
                                />
                                <span className="text-muted-foreground">to</span>
                                <Input
                                  type="time"
                                  value={firstSlot.close}
                                  onChange={(e) => {
                                    const currentHours = form.getValues(`businessHours.${day.key}`) || [];
                                    const updatedHours = currentHours.length > 0 
                                      ? [{ ...currentHours[0], close: e.target.value }]
                                      : [{ open: "09:00", close: e.target.value }];
                                    form.setValue(`businessHours.${day.key}`, updatedHours);
                                  }}
                                  className="w-32"
                                  data-testid={`input-${day.key}-close`}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  {/* Booking Rules */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Booking Rules</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Configure lead times, booking windows, and buffer periods
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="leadTimeMinutes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Lead Time (minutes)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-lead-time"
                                />
                              </FormControl>
                              <FormDescription>
                                Minimum time required between booking and appointment
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="bookingWindow.maxDaysFromNow"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Booking Window (days)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-booking-window"
                                />
                              </FormControl>
                              <FormDescription>
                                Maximum days in advance customers can book (0 = no limit)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="buffers.beforeMinutes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Buffer Before (minutes)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-buffer-before"
                                />
                              </FormControl>
                              <FormDescription>
                                Preparation time before each appointment
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="buffers.afterMinutes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Buffer After (minutes)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-buffer-after"
                                />
                              </FormControl>
                              <FormDescription>
                                Cleanup time after each appointment
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="general" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>General Settings</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Basic salon configuration and preferences
                      </p>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-center py-8">
                        General settings coming soon...
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="team" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Team Settings</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Configure team roles and permissions
                      </p>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-center py-8">
                        Team settings coming soon...
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </form>
          </Form>
        </main>
      </div>
    </div>
  );
}