import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Palette, 
  Globe, 
  Shield, 
  Zap,
  Save,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Info
} from "lucide-react";

const globalSettingsSchema = z.object({
  // Platform Settings
  platformName: z.string().min(1, "Platform name is required"),
  platformDescription: z.string().optional(),
  defaultTimezone: z.string().min(1, "Default timezone is required"),
  defaultCurrency: z.string().min(1, "Default currency is required"),
  
  // Default Website Settings
  defaultTemplate: z.string().min(1, "Default template is required"),
  defaultColors: z.object({
    primary: z.string(),
    secondary: z.string(),
    accent: z.string(),
  }),
  
  // Security Settings
  enableTwoFactor: z.boolean(),
  sessionTimeout: z.number().min(5).max(1440),
  passwordMinLength: z.number().min(6).max(50),
  requirePasswordComplexity: z.boolean(),
  
  // Performance Settings
  enableCaching: z.boolean(),
  enableCompression: z.boolean(),
  enableCDN: z.boolean(),
  maxUploadSize: z.number().min(1).max(100),
  
  // Email Settings
  fromName: z.string().optional(),
  fromEmail: z.string().email("Must be a valid email").optional(),
  enableEmailNotifications: z.boolean(),
  
  // Analytics Settings
  enableAnalytics: z.boolean(),
  enableHeatmaps: z.boolean(),
  enableErrorTracking: z.boolean(),
  dataRetentionDays: z.number().min(30).max(365),
  
  // API Keys
  stripeSecretKey: z.string().optional(),
  stripePublicKey: z.string().optional(),
  sendGridApiKey: z.string().optional(),
});

type GlobalSettingsForm = z.infer<typeof globalSettingsSchema>;

interface GlobalSettings extends GlobalSettingsForm {
  id: string;
  updatedAt: string;
  updatedBy: string;
}

export default function WebsiteGlobalSettings() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("platform");

  const { data: settings, isLoading } = useQuery<GlobalSettings>({
    queryKey: ["/api/admin/global-settings"],
  });

  const form = useForm<GlobalSettingsForm>({
    resolver: zodResolver(globalSettingsSchema),
    defaultValues: {
      platformName: "BeautyHub Platform",
      platformDescription: "Multi-salon beauty platform for seamless bookings and management",
      defaultTimezone: "Europe/London",
      defaultCurrency: "GBP",
      defaultTemplate: "default",
      defaultColors: {
        primary: "#f97316",
        secondary: "#f3f4f6",
        accent: "#3b82f6",
      },
      enableTwoFactor: false,
      sessionTimeout: 120,
      passwordMinLength: 8,
      requirePasswordComplexity: true,
      enableCaching: true,
      enableCompression: true,
      enableCDN: false,
      maxUploadSize: 10,
      fromName: "BeautyHub Platform",
      fromEmail: "noreply@beautyhub.com",
      enableEmailNotifications: true,
      enableAnalytics: true,
      enableHeatmaps: false,
      enableErrorTracking: true,
      dataRetentionDays: 365,
      stripeSecretKey: "",
      stripePublicKey: "",
      sendGridApiKey: "",
    },
  });

  // Update form when data loads
  useEffect(() => {
    if (settings) {
      form.reset(settings);
    }
  }, [settings, form]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: GlobalSettingsForm) => {
      return await apiRequest("/api/admin/global-settings", {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Global settings have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/global-settings"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetToDefaultsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/admin/global-settings/reset", {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "Settings Reset",
        description: "All settings have been reset to defaults.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/global-settings"] });
    },
  });

  const onSubmit = (data: GlobalSettingsForm) => {
    updateSettingsMutation.mutate(data);
  };

  const handleResetToDefaults = () => {
    if (confirm("Are you sure you want to reset all settings to defaults? This action cannot be undone.")) {
      resetToDefaultsMutation.mutate();
    }
  };

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-global-settings-title">
              Global Settings
            </h1>
            <p className="text-muted-foreground mt-1">Configure platform-wide settings and defaults</p>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline" 
              onClick={handleResetToDefaults}
              disabled={resetToDefaultsMutation.isPending}
              data-testid="button-reset-defaults"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
            <Button 
              onClick={form.handleSubmit(onSubmit)}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-settings"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateSettingsMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>

        {/* Settings Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="platform" data-testid="tab-platform">
                  <Settings className="h-4 w-4 mr-2" />
                  Platform
                </TabsTrigger>
                <TabsTrigger value="design" data-testid="tab-design">
                  <Palette className="h-4 w-4 mr-2" />
                  Design
                </TabsTrigger>
                <TabsTrigger value="security" data-testid="tab-security">
                  <Shield className="h-4 w-4 mr-2" />
                  Security
                </TabsTrigger>
                <TabsTrigger value="performance" data-testid="tab-performance">
                  <Zap className="h-4 w-4 mr-2" />
                  Performance
                </TabsTrigger>
                <TabsTrigger value="integrations" data-testid="tab-integrations">
                  <Globe className="h-4 w-4 mr-2" />
                  Integrations
                </TabsTrigger>
              </TabsList>

              <TabsContent value="platform" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Platform Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="platformName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Platform Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-platform-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="platformDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Platform Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={3} data-testid="textarea-platform-description" />
                          </FormControl>
                          <FormDescription>
                            This description appears in platform communications and SEO
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="defaultTimezone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Default Timezone</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-default-timezone">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Europe/London">London (GMT)</SelectItem>
                                <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                                <SelectItem value="America/New_York">New York (EST)</SelectItem>
                                <SelectItem value="America/Los_Angeles">Los Angeles (PST)</SelectItem>
                                <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                                <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="defaultCurrency"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Default Currency</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-default-currency">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="GBP">British Pound (£)</SelectItem>
                                <SelectItem value="USD">US Dollar ($)</SelectItem>
                                <SelectItem value="EUR">Euro (€)</SelectItem>
                                <SelectItem value="CAD">Canadian Dollar (C$)</SelectItem>
                                <SelectItem value="AUD">Australian Dollar (A$)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="design" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Default Website Design</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="defaultTemplate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Default Template</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-default-template">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="default">Default Template</SelectItem>
                              <SelectItem value="minimal">Minimal Template</SelectItem>
                              <SelectItem value="gallery">Gallery Template</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            New salons will use this template by default
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-4">
                      <Label>Default Color Scheme</Label>
                      <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="defaultColors.primary"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Primary Color</FormLabel>
                              <FormControl>
                                <div className="flex items-center space-x-2">
                                  <Input 
                                    type="color" 
                                    {...field} 
                                    className="w-12 h-10 rounded border cursor-pointer"
                                    data-testid="input-primary-color"
                                  />
                                  <Input 
                                    {...field} 
                                    className="font-mono text-sm"
                                    data-testid="input-primary-color-text"
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="defaultColors.secondary"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Secondary Color</FormLabel>
                              <FormControl>
                                <div className="flex items-center space-x-2">
                                  <Input 
                                    type="color" 
                                    {...field} 
                                    className="w-12 h-10 rounded border cursor-pointer"
                                    data-testid="input-secondary-color"
                                  />
                                  <Input 
                                    {...field} 
                                    className="font-mono text-sm"
                                    data-testid="input-secondary-color-text"
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="defaultColors.accent"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Accent Color</FormLabel>
                              <FormControl>
                                <div className="flex items-center space-x-2">
                                  <Input 
                                    type="color" 
                                    {...field} 
                                    className="w-12 h-10 rounded border cursor-pointer"
                                    data-testid="input-accent-color"
                                  />
                                  <Input 
                                    {...field} 
                                    className="font-mono text-sm"
                                    data-testid="input-accent-color-text"
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="security" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="enableTwoFactor"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Two-Factor Authentication</FormLabel>
                            <FormDescription>
                              Require 2FA for all admin accounts
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-two-factor"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="sessionTimeout"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Session Timeout (minutes)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                data-testid="input-session-timeout"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="passwordMinLength"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min. Password Length</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                data-testid="input-password-min-length"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="requirePasswordComplexity"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Password Complexity</FormLabel>
                            <FormDescription>
                              Require uppercase, lowercase, numbers, and symbols
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-password-complexity"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Performance Optimization</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="enableCaching"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Enable Caching</FormLabel>
                            <FormDescription>
                              Cache frequently accessed content for faster loading
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-caching"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enableCompression"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Enable Compression</FormLabel>
                            <FormDescription>
                              Compress responses to reduce bandwidth usage
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-compression"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enableCDN"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Enable CDN</FormLabel>
                            <FormDescription>
                              Use content delivery network for static assets
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-cdn"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="maxUploadSize"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Max Upload Size (MB)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="input-max-upload-size"
                            />
                          </FormControl>
                          <FormDescription>
                            Maximum file size for image and document uploads
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="integrations" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Email Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="enableEmailNotifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Email Notifications</FormLabel>
                              <FormDescription>
                                Send automated email notifications
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-email-notifications"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="fromName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>From Name</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-from-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="fromEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>From Email</FormLabel>
                            <FormControl>
                              <Input type="email" {...field} data-testid="input-from-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Analytics Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="enableAnalytics"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Analytics Tracking</FormLabel>
                              <FormDescription>
                                Track website usage and performance
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-analytics"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="enableHeatmaps"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Heatmap Tracking</FormLabel>
                              <FormDescription>
                                Track user interactions and scrolling
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-heatmaps"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="enableErrorTracking"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Error Tracking</FormLabel>
                              <FormDescription>
                                Monitor and log application errors
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-error-tracking"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dataRetentionDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data Retention (days)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                data-testid="input-data-retention"
                              />
                            </FormControl>
                            <FormDescription>
                              How long to keep analytics data
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* Payment & API Configuration */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      Payment & API Configuration
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        <strong>Important:</strong> Configure your API keys here for platform portability. 
                        These settings take precedence over environment variables and will work when you deploy outside of Replit.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium text-sm">Stripe Configuration</h4>
                      <FormField
                        control={form.control}
                        name="stripeSecretKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stripe Secret Key</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                {...field} 
                                placeholder="sk_test_... or sk_live_..." 
                                data-testid="input-stripe-secret-key"
                              />
                            </FormControl>
                            <FormDescription>
                              Your Stripe secret key (starts with sk_test_ or sk_live_)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="stripePublicKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stripe Publishable Key</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                placeholder="pk_test_... or pk_live_..." 
                                data-testid="input-stripe-public-key"
                              />
                            </FormControl>
                            <FormDescription>
                              Your Stripe publishable key (starts with pk_test_ or pk_live_)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="border-t pt-4 space-y-4">
                      <h4 className="font-medium text-sm">Email Service Configuration</h4>
                      <FormField
                        control={form.control}
                        name="sendGridApiKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SendGrid API Key</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                {...field} 
                                placeholder="SG...." 
                                data-testid="input-sendgrid-api-key"
                              />
                            </FormControl>
                            <FormDescription>
                              Your SendGrid API key for sending emails (optional - uses mock service in development)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </form>
        </Form>

        {/* Status Info */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm">Last updated: {settings?.updatedAt || 'Never'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Info className="h-4 w-4 text-blue-600" />
                <span className="text-sm">Updated by: {settings?.updatedBy || 'System'}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}