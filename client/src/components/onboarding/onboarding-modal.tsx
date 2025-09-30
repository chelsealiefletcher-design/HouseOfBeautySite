import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertSalonSchema } from "@shared/schema";

const onboardingSchema = insertSalonSchema.extend({
  services: z.array(z.string()).optional(),
  // Override nullable fields to be required strings for the form
  phone: z.string().optional(),
  address: z.string().optional(), 
  description: z.string().optional(),
  subscriptionFee: z.string().optional(),
  primaryColor: z.string().default("#f97316"),
  secondaryColor: z.string().default("#f3f4f6"),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

interface OnboardingModalProps {
  onClose: () => void;
}

export function OnboardingModal({ onClose }: OnboardingModalProps) {
  const [step, setStep] = useState(1);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: "",
      slug: "",
      email: "",
      phone: "",
      address: "",
      description: "",
      paymentModel: "commission" as const,
      subscriptionFee: "",
      commissionRate: "5.00",
      primaryColor: "#f97316",
      secondaryColor: "#f3f4f6",
      services: [],
      ownerId: "",
    },
  });

  const createSalonMutation = useMutation({
    mutationFn: async (data: OnboardingFormData) => {
      const response = await apiRequest("/api/salons", {
        method: "POST",
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Salon Created Successfully! 🎉",
        description: "The salon has been added to the platform. A one-time onboarding link will be generated for the salon owner.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/salons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/platform/stats"] });
      
      // Auto-close after showing success for 2 seconds
      setTimeout(() => {
        onClose();
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create salon",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: OnboardingFormData) => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      createSalonMutation.mutate(data);
    }
  };

  const generateSlug = (name: string) => {
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    // Add a random suffix to ensure uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${baseSlug}-${randomSuffix}`;
  };

  const watchName = form.watch("name");
  if (watchName && !form.getValues("slug")) {
    form.setValue("slug", generateSlug(watchName));
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="modal-onboarding">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold" data-testid="text-modal-title">
            Add New Salon - Step {step} of 3
          </DialogTitle>
          <p className="text-muted-foreground">Set up a new salon on the platform</p>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3].map((stepNumber) => (
            <div key={stepNumber} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                stepNumber <= step 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted text-muted-foreground'
              }`}>
                {stepNumber}
              </div>
              <span className={`ml-2 text-sm font-medium ${
                stepNumber <= step ? 'text-foreground' : 'text-muted-foreground'
              }`}>
                {stepNumber === 1 && 'Basic Info'}
                {stepNumber === 2 && 'Payment Model'}
                {stepNumber === 3 && 'Services & Branding'}
              </span>
              {stepNumber < 3 && <div className="flex-1 h-px bg-muted mx-4"></div>}
            </div>
          ))}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salon Name *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter salon name" 
                            {...field} 
                            data-testid="input-salon-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address *</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="owner@salon.com" 
                            {...field}
                            data-testid="input-salon-email"
                          />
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
                          <Input 
                            type="tel" 
                            placeholder="+44 1234 567890" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-salon-phone"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Custom Domain</FormLabel>
                        <FormControl>
                          <div className="flex">
                            <Input 
                              placeholder="salon-name" 
                              {...field}
                              data-testid="input-salon-slug"
                            />
                            <span className="px-3 py-2 bg-muted border border-l-0 border-border rounded-r-lg text-muted-foreground">
                              .beautyhub.com
                            </span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter full address" 
                            className="h-20 resize-none"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-salon-address"
                          />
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
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Brief description of the salon" 
                            className="h-20 resize-none"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-salon-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-foreground mb-2">Choose Payment Model</h3>
                  <p className="text-muted-foreground">Select how this salon will be charged for using the platform</p>
                </div>

                <FormField
                  control={form.control}
                  name="paymentModel"
                  render={({ field }) => (
                    <FormItem>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(['subscription', 'commission', 'hybrid'] as const).map((model) => (
                          <div
                            key={model}
                            className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                              field.value === model
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:border-primary/50'
                            }`}
                            onClick={() => field.onChange(model)}
                            data-testid={`option-payment-${model}`}
                          >
                            <div className="text-center">
                              <h4 className="font-semibold text-foreground mb-2 capitalize">
                                {model}
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {model === 'subscription' && 'Fixed monthly fee regardless of booking volume'}
                                {model === 'commission' && 'Percentage fee per booking with no monthly cost'}
                                {model === 'hybrid' && 'Small monthly fee plus reduced commission per booking'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </FormItem>
                  )}
                />

                {(form.watch("paymentModel") === "subscription" || form.watch("paymentModel") === "hybrid") && (
                  <FormField
                    control={form.control}
                    name="subscriptionFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Monthly Subscription Fee (£)
                          {form.watch("paymentModel") === "hybrid" && (
                            <span className="text-xs text-muted-foreground ml-2">(Lower fee for hybrid model)</span>
                          )}
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder={form.watch("paymentModel") === "hybrid" ? "29.00" : "89.00"}
                            {...field}
                            value={field.value || ""}
                            data-testid="input-subscription-fee"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {(form.watch("paymentModel") === "commission" || form.watch("paymentModel") === "hybrid") && (
                  <FormField
                    control={form.control}
                    name="commissionRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Commission Rate (%)
                          {form.watch("paymentModel") === "hybrid" && (
                            <span className="text-xs text-muted-foreground ml-2">(Lower rate for hybrid model)</span>
                          )}
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder={form.watch("paymentModel") === "hybrid" ? "2.50" : "5.00"}
                            {...field}
                            value={field.value || ""}
                            data-testid="input-commission-rate"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <FormField
                      control={form.control}
                      name="services"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Services Offered *</FormLabel>
                          <div className="space-y-2 mt-2">
                            {[
                              'Hair Services',
                              'Nail Services', 
                              'Facial Treatments',
                              'Massage Therapy',
                              'Eyebrow & Lash Services',
                              'Makeup Services'
                            ].map((service) => (
                              <div key={service} className="flex items-center space-x-2">
                                <Checkbox
                                  id={service}
                                  checked={field.value?.includes(service)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      field.onChange([...(field.value || []), service]);
                                    } else {
                                      field.onChange(field.value?.filter(s => s !== service));
                                    }
                                  }}
                                  data-testid={`checkbox-service-${service.toLowerCase().replace(/\s+/g, '-')}`}
                                />
                                <Label htmlFor={service} className="text-sm text-foreground">
                                  {service}
                                </Label>
                              </div>
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="primaryColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary Brand Color</FormLabel>
                          <FormControl>
                            <div className="flex items-center space-x-3">
                              <Input 
                                type="color" 
                                {...field} 
                                value={field.value || "#f97316"}
                                className="w-16 h-10 p-1"
                                data-testid="input-primary-color"
                              />
                              <Input 
                                type="text" 
                                {...field} 
                                value={field.value || "#f97316"}
                                placeholder="#f97316"
                                data-testid="input-primary-color-text"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-medium text-foreground mb-2">Preview</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        This is how your salon's branding will look
                      </p>
                      <div className="space-y-2">
                        <div 
                          className="w-full h-8 rounded text-white flex items-center justify-center text-sm font-medium"
                          style={{ backgroundColor: form.watch("primaryColor") || "#f97316" }}
                        >
                          {form.watch("name") || "Salon Name"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-6 border-t border-border">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={onClose}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              
              <div className="flex space-x-3">
                {step > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setStep(step - 1)}
                    data-testid="button-previous"
                  >
                    Previous
                  </Button>
                )}
                
                <Button 
                  type="submit" 
                  disabled={createSalonMutation.isPending}
                  data-testid="button-continue"
                >
                  {createSalonMutation.isPending && (
                    <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
                  )}
                  {step === 3 ? 'Create Salon' : 'Continue'}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
