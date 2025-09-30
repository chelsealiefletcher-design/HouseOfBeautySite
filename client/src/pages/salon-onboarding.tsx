import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";
import { Loader2 } from "lucide-react";

const onboardingSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  description: z.string().min(10, "Please provide a description of at least 10 characters"),
  phone: z.string().min(10, "Valid phone number is required"),
  address: z.string().min(5, "Complete address is required"),
  adminFirstName: z.string().min(1, "First name is required"),
  adminLastName: z.string().min(1, "Last name is required"),
  adminEmail: z.string().email("Valid email is required"),
  adminPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Please confirm your password"),
}).refine((data) => data.adminPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

interface TokenData {
  salonId: string;
  salonName: string;
  salonSlug: string;
  email: string;
  onboardingToken: string;
  valid: boolean;
}

export default function SalonOnboarding() {
  const { token } = useParams<{ token: string }>();
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const { toast } = useToast();
  
  const steps = [
    { id: 1, title: "Welcome", description: "Verify your salon details" },
    { id: 2, title: "Business Info", description: "Complete your salon information" },
    { id: 3, title: "Admin Account", description: "Create your admin account" },
    { id: 4, title: "Complete", description: "Finalize your setup" },
  ];

  // Validate onboarding token
  const { data: tokenData, isLoading: isValidating, error } = useQuery<TokenData>({
    queryKey: [`/api/onboarding/${token}`],
    enabled: !!token,
  });

  const form = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      businessName: "",
      description: "",
      phone: "",
      address: "",
      adminFirstName: "",
      adminLastName: "",
      adminEmail: "",
      adminPassword: "",
      confirmPassword: "",
    },
  });

  // Set default values when token data loads
  useEffect(() => {
    if (tokenData) {
      form.setValue("businessName", tokenData.salonName);
      form.setValue("adminEmail", tokenData.email);
    }
  }, [tokenData, form]);

  const completeOnboardingMutation = useMutation({
    mutationFn: async (data: OnboardingFormData) => {
      const response = await apiRequest(`/api/onboarding/${token}/complete`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Welcome to your salon! 🎉",
        description: "Your account has been set up successfully. Redirecting to your dashboard...",
      });
      
      // Redirect to salon dashboard after a brief delay
      setTimeout(() => {
        setLocation("/dashboard");
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete onboarding",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: OnboardingFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Current step:", currentStep);
    console.log("Form errors:", form.formState.errors);
    
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    } else {
      completeOnboardingMutation.mutate(data);
    }
  };
  
  const handleCompleteSetup = async () => {
    console.log("Complete Setup button clicked");
    const isValid = await form.trigger();
    console.log("Form validation result:", isValid);
    console.log("Form errors:", form.formState.errors);
    
    if (!isValid) {
      const errors = form.formState.errors;
      
      // Find which step has the first error
      let errorStep = 4;
      if (errors.businessName || errors.description || errors.phone || errors.address) {
        errorStep = 2;
      } else if (errors.adminFirstName || errors.adminLastName || errors.adminEmail || errors.adminPassword || errors.confirmPassword) {
        errorStep = 3;
      }
      
      // Navigate to the step with errors
      if (errorStep !== currentStep) {
        setCurrentStep(errorStep);
      }
      
      // Get the first error field name
      const firstErrorField = Object.keys(errors)[0];
      const errorMessage = errors[firstErrorField as keyof typeof errors]?.message || "Please check all fields and correct any errors.";
      
      toast({
        title: "Please fix the following errors",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="text-center p-8">
            <h2 className="text-xl font-semibold mb-4">Invalid Link</h2>
            <p className="text-muted-foreground">
              This onboarding link is invalid. Please contact support for assistance.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isValidating) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="text-center p-8">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Validating your onboarding link...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !tokenData?.valid) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="text-center p-8">
            <h2 className="text-xl font-semibold mb-4">Invalid or Expired Link</h2>
            <p className="text-muted-foreground mb-4">
              This onboarding link is invalid or has expired. Please contact support for a new link.
            </p>
            <Badge variant="destructive">Token Expired</Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-foreground">
            Welcome to BeautyHub! 
          </CardTitle>
          <p className="text-muted-foreground">
            Complete your salon setup for <strong>{tokenData.salonName}</strong>
          </p>
        </CardHeader>
        
        <CardContent>
          {/* Progress Bar */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  step.id <= currentStep 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {step.id}
                </div>
                <div className="ml-2 hidden sm:block">
                  <p className={`text-sm font-medium ${
                    step.id <= currentStep ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="flex-1 h-px bg-border mx-4 min-w-8"></div>
                )}
              </div>
            ))}
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Welcome */}
              {currentStep === 1 && (
                <div className="text-center space-y-6">
                  <div>
                    <h3 className="text-xl font-semibold mb-4">Welcome to Your Salon Setup!</h3>
                    <p className="text-muted-foreground mb-6">
                      You're about to set up <strong>{tokenData.salonName}</strong> on the BeautyHub platform.
                      This process will take just a few minutes to complete.
                    </p>
                  </div>
                  
                  <div className="bg-muted/50 rounded-lg p-6 text-left">
                    <h4 className="font-medium mb-3">Your Salon Details:</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Salon Name:</strong> {tokenData.salonName}</p>
                      <p><strong>Domain:</strong> {tokenData.salonSlug}.beautyhub.com</p>
                      <p><strong>Contact Email:</strong> {tokenData.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Business Information */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-center">Complete Your Business Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-businessName" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input {...field} type="tel" data-testid="input-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Address</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Enter your complete business address..." data-testid="input-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Tell us about your salon and the services you offer..." data-testid="input-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Step 3: Admin Account */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-center">Create Your Admin Account</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="adminFirstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-adminFirstName" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="adminLastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-adminLastName" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="adminEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" data-testid="input-adminEmail" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="adminPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input {...field} type="password" data-testid="input-adminPassword" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input {...field} type="password" data-testid="input-confirmPassword" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Step 4: Complete */}
              {currentStep === 4 && (
                <div className="text-center space-y-6">
                  <h3 className="text-xl font-semibold">Ready to Complete Setup!</h3>
                  <p className="text-muted-foreground">
                    Review your information and click "Complete Setup" to finish configuring your salon.
                  </p>
                  
                  <div className="bg-muted/50 rounded-lg p-6 text-left space-y-4">
                    <h4 className="font-medium">Setup Summary:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>Business:</strong> {form.watch("businessName")}</p>
                        <p><strong>Phone:</strong> {form.watch("phone")}</p>
                        <p><strong>Email:</strong> {form.watch("adminEmail")}</p>
                      </div>
                      <div>
                        <p><strong>Admin:</strong> {form.watch("adminFirstName")} {form.watch("adminLastName")}</p>
                        <p><strong>Domain:</strong> {tokenData.salonSlug}.beautyhub.com</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-4 justify-center pt-6">
                {currentStep > 1 && (
                  <Button 
                    type="button"
                    variant="outline" 
                    onClick={() => setCurrentStep(currentStep - 1)}
                    data-testid="button-back"
                    disabled={completeOnboardingMutation.isPending}
                  >
                    Back
                  </Button>
                )}
                
                {currentStep < 4 ? (
                  <Button 
                    type="button"
                    onClick={() => setCurrentStep(currentStep + 1)}
                    data-testid="button-next"
                  >
                    Next
                  </Button>
                ) : (
                  <Button 
                    type="submit"
                    data-testid="button-complete"
                    disabled={completeOnboardingMutation.isPending}
                    onClick={(e) => {
                      handleCompleteSetup();
                    }}
                  >
                    {completeOnboardingMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Setting up...
                      </>
                    ) : (
                      'Complete Setup'
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
