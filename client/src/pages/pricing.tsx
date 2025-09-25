import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { trackEvent } from "@/lib/analytics";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { StripeCheckout } from "@/components/ui/stripe-checkout";
import { 
  Check, 
  Star, 
  TrendingUp, 
  Users, 
  Calendar,
  BarChart3,
  Shield,
  Headphones,
  Zap,
  Building2,
  Crown,
  ArrowRight,
  Loader2,
  X,
  Calculator,
  MessageCircle,
  Mail,
  Phone,
  Award,
  Lock,
  ChevronDown,
  ChevronUp,
  Banknote,
  Clock
} from "lucide-react";

interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'basic' | 'professional' | 'enterprise';
  description: string;
  monthlyPrice: string;
  annualPrice: string;
  stripePriceIdMonthly?: string;
  stripePriceIdAnnual?: string;
  maxStaffMembers?: number;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

const defaultPlans: SubscriptionPlan[] = [
  {
    id: 'basic',
    name: 'Starter',
    tier: 'basic',
    description: 'Perfect for small salons getting started - 1 location, basic features',
    monthlyPrice: '29.00',
    annualPrice: '290.00',
    maxStaffMembers: 3,
    features: [
      'Up to 3 staff members',
      'Basic booking system',
      'Customer management',
      'Email notifications',
      'Standard support',
      'Mobile app access',
      'Basic analytics'
    ],
    isActive: true,
    sortOrder: 1
  },
  {
    id: 'professional',
    name: 'Professional',
    tier: 'professional',
    description: 'Most popular - Unlimited features to scale your business',
    monthlyPrice: '79.00',
    annualPrice: '790.00',
    maxStaffMembers: 10,
    features: [
      'Up to 10 staff members',
      'Advanced booking with calendar sync',
      'Customer profiles and history',
      'SMS & email notifications',
      'Analytics dashboard',
      'Priority support',
      'Custom branding',
      'Payment processing',
      'Online booking widget',
      'Staff scheduling',
      'Customer loyalty program'
    ],
    isActive: true,
    sortOrder: 2
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tier: 'enterprise',
    description: 'Multiple locations with advanced analytics for large businesses',
    monthlyPrice: '149.00',
    annualPrice: '1490.00',
    maxStaffMembers: undefined,
    features: [
      'Unlimited staff members',
      'Multi-location management',
      'Advanced analytics and reporting',
      'API access',
      'White-label options',
      'Dedicated account manager',
      'Custom integrations',
      'Advanced staff permissions',
      'Bulk operations',
      'Custom workflows',
      'Priority phone support',
      '99.9% uptime SLA'
    ],
    isActive: true,
    sortOrder: 3
  }
];

export default function Pricing() {
  const [isAnnual, setIsAnnual] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [checkoutData, setCheckoutData] = useState<{
    clientSecret: string;
    planName: string;
    amount: string;
  } | null>(null);
  
  // ROI Calculator states
  const [currentAppointments, setCurrentAppointments] = useState<number>(100);
  const [averageValue, setAverageValue] = useState<number>(45);
  const [noShowRate, setNoShowRate] = useState<number>(20);
  
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Fetch subscription plans
  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ['/api/subscription-plans'],
    select: (data: SubscriptionPlan[]) => data.length > 0 ? data : defaultPlans
  });

  // Create subscription mutation
  const createSubscription = useMutation({
    mutationFn: async ({ planId, billingInterval }: { planId: string; billingInterval: 'monthly' | 'annually' }) => {
      return apiRequest('/api/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, billingInterval })
      });
    },
    onSuccess: (data) => {
      if (data.clientSecret) {
        // Find the selected plan details for display
        const plan = plans?.find(p => p.id === selectedPlan);
        const price = isAnnual ? plan?.annualPrice : plan?.monthlyPrice;
        
        setCheckoutData({
          clientSecret: data.clientSecret,
          planName: plan?.name || 'Subscription',
          amount: price || '0.00'
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to create payment session",
          variant: "destructive",
        });
      }
      setSelectedPlan(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      trackEvent('click', 'pricing', `${plan.tier}_plan_login_required`);
      window.location.href = '/api/login?redirect=/post-login';
      return;
    }

    trackEvent('click', 'pricing', `${plan.tier}_plan_${isAnnual ? 'annual' : 'monthly'}`);
    
    setSelectedPlan(plan.id);
    await createSubscription.mutateAsync({
      planId: plan.id,
      billingInterval: isAnnual ? 'annually' : 'monthly'
    });
    setSelectedPlan(null);
  };

  const calculateSavings = (monthlyPrice: string, annualPrice: string) => {
    const monthly = parseFloat(monthlyPrice) * 12;
    const annual = parseFloat(annualPrice);
    return Math.round(monthly - annual);
  };

  // ROI Calculator functions
  const calculateROI = () => {
    const monthlyRevenueLoss = (currentAppointments * (noShowRate / 100) * averageValue);
    const annualRevenueLoss = monthlyRevenueLoss * 12;
    const reductionRate = 0.7; // 70% reduction in no-shows with BeautyHub
    const potentialSavings = annualRevenueLoss * reductionRate;
    
    return {
      monthlyLoss: Math.round(monthlyRevenueLoss),
      annualLoss: Math.round(annualRevenueLoss),
      potentialSavings: Math.round(potentialSavings),
      roiMultiple: Math.round(potentialSavings / (79 * 12)) // Assuming Professional plan
    };
  };

  const roiData = calculateROI();

  if (plansLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // SEO meta tags (would normally be handled by React Helmet or similar)
  useEffect(() => {
    document.title = "Pricing Plans - Professional Beauty Salon Management | BeautyHub";
    
    // Update meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Compare BeautyHub pricing plans for beauty salons. Starter £29, Professional £79, Enterprise £149/month. 14-day free trial, no setup fees. UK-focused salon management software.');
    }
    
    // Add structured data for pricing
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "BeautyHub",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "offers": [
        {
          "@type": "Offer",
          "name": "Starter Plan",
          "price": "29",
          "priceCurrency": "GBP",
          "billingIncrement": "P1M",
          "description": "Perfect for small salons getting started - 1 location, basic features"
        },
        {
          "@type": "Offer", 
          "name": "Professional Plan",
          "price": "79",
          "priceCurrency": "GBP",
          "billingIncrement": "P1M",
          "description": "Most popular - Unlimited features to scale your business"
        },
        {
          "@type": "Offer",
          "name": "Enterprise Plan", 
          "price": "149",
          "priceCurrency": "GBP",
          "billingIncrement": "P1M",
          "description": "Multiple locations with advanced analytics for large businesses"
        }
      ]
    };
    
    let structuredDataScript = document.getElementById('pricing-structured-data') as HTMLScriptElement;
    if (!structuredDataScript) {
      structuredDataScript = document.createElement('script') as HTMLScriptElement;
      structuredDataScript.id = 'pricing-structured-data';
      structuredDataScript.type = 'application/ld+json';
      document.head.appendChild(structuredDataScript);
    }
    structuredDataScript.textContent = JSON.stringify(structuredData);
    
    return () => {
      // Cleanup structured data when component unmounts
      const script = document.getElementById('pricing-structured-data');
      if (script) {
        script.remove();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/5 py-20 lg:py-32">
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-6 px-4 py-2" data-testid="badge-pricing-hero">
              💎 Transparent Pricing - No Hidden Fees
            </Badge>
            
            <h1 className="text-5xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
              Choose Your 
              <span className="bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent"> Success Plan</span>
            </h1>
            
            <p className="text-xl lg:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              Join thousands of beauty professionals who've transformed their businesses with BeautyHub. 
              Start your 14-day free trial today and see the difference professional salon management makes.
            </p>

            {/* Billing Toggle */}
            <div className="flex items-center justify-center gap-4 mb-12 p-4 bg-muted/20 rounded-full max-w-md mx-auto">
              <span className={`font-medium ${!isAnnual ? 'text-foreground' : 'text-muted-foreground'}`}>
                Monthly
              </span>
              <Switch
                checked={isAnnual}
                onCheckedChange={setIsAnnual}
                data-testid="switch-billing-toggle"
              />
              <span className={`font-medium ${isAnnual ? 'text-foreground' : 'text-muted-foreground'}`}>
                Annual
              </span>
              {isAnnual && (
                <Badge variant="secondary" className="ml-2">
                  Save 2 months!
                </Badge>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-20" data-testid="section-pricing-cards">
        <div className="container mx-auto px-6">
          <div className="grid lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
            {plans?.map((plan) => {
              const isPopular = plan.tier === 'professional';
              const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
              const savings = isAnnual ? calculateSavings(plan.monthlyPrice, plan.annualPrice) : 0;
              const isLoading = selectedPlan === plan.id && createSubscription.isPending;

              return (
                <Card 
                  key={plan.id}
                  className={`relative ${isPopular ? 'border-primary shadow-2xl scale-105' : 'border-border'} transition-all duration-300 hover:shadow-lg`}
                  data-testid={`card-pricing-${plan.tier}`}
                >
                  {isPopular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <Badge className="px-4 py-1 bg-primary text-primary-foreground">
                        <Star className="w-3 h-3 mr-1" />
                        Most Popular
                      </Badge>
                    </div>
                  )}

                  <CardHeader className="text-center pb-8">
                    <div className="flex items-center justify-center mb-4">
                      {plan.tier === 'basic' && <Users className="w-8 h-8 text-primary" />}
                      {plan.tier === 'professional' && <TrendingUp className="w-8 h-8 text-primary" />}
                      {plan.tier === 'enterprise' && <Crown className="w-8 h-8 text-primary" />}
                    </div>
                    
                    <CardTitle className="text-2xl mb-2">{plan.name}</CardTitle>
                    <p className="text-muted-foreground mb-6">{plan.description}</p>
                    
                    <div className="space-y-2">
                      <div className="text-5xl font-bold text-foreground">
                        £{price}
                        <span className="text-lg font-normal text-muted-foreground">
                          /{isAnnual ? 'year' : 'month'}
                        </span>
                      </div>
                      
                      {isAnnual && savings > 0 && (
                        <div className="text-sm text-green-600 font-medium">
                          Save £{savings} per year
                        </div>
                      )}
                      
                      {plan.maxStaffMembers && (
                        <div className="text-sm text-muted-foreground">
                          Up to {plan.maxStaffMembers} staff members
                        </div>
                      )}
                      {!plan.maxStaffMembers && (
                        <div className="text-sm text-muted-foreground">
                          Unlimited staff members
                        </div>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <Button 
                      className={`w-full py-4 text-lg font-semibold ${isPopular ? '' : 'variant-outline'}`}
                      variant={isPopular ? 'default' : 'outline'}
                      onClick={() => handleSelectPlan(plan)}
                      disabled={isLoading}
                      data-testid={`button-select-${plan.tier}`}
                    >
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : null}
                      {isAuthenticated ? 'Start Subscription' : 'Start Free Trial'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>

                    <div className="space-y-3">
                      <h4 className="font-semibold text-foreground">Everything included:</h4>
                      <ul className="space-y-3">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Comparison */}
      <section className="py-20 bg-muted/30" data-testid="section-features-comparison">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-4">
                Compare Plans & Features
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Choose the perfect plan for your salon's needs. Upgrade or downgrade anytime.
              </p>
            </div>

            <div className="bg-background rounded-2xl shadow-lg p-8 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-4 px-6 font-semibold">Features</th>
                    <th className="text-center py-4 px-6 font-semibold">Basic</th>
                    <th className="text-center py-4 px-6 font-semibold">Professional</th>
                    <th className="text-center py-4 px-6 font-semibold">Enterprise</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td className="py-4 px-6 font-medium">Staff Members</td>
                    <td className="text-center py-4 px-6">Up to 3</td>
                    <td className="text-center py-4 px-6">Up to 10</td>
                    <td className="text-center py-4 px-6">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Booking System</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Customer Management</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">SMS Notifications</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Analytics Dashboard</td>
                    <td className="text-center py-4 px-6">Basic</td>
                    <td className="text-center py-4 px-6">Advanced</td>
                    <td className="text-center py-4 px-6">Enterprise</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Custom Branding</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Multi-location</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">API Access</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6">-</td>
                    <td className="text-center py-4 px-6"><Check className="h-4 w-4 text-green-500 mx-auto" /></td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Support</td>
                    <td className="text-center py-4 px-6">Email</td>
                    <td className="text-center py-4 px-6">Priority</td>
                    <td className="text-center py-4 px-6">Dedicated</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Guarantees */}
      <section className="py-20" data-testid="section-trust-guarantees">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-4">
                Why Choose BeautyHub?
              </h2>
              <p className="text-xl text-muted-foreground">
                Join thousands of successful salon owners who trust BeautyHub
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">30-Day Money Back</h3>
                <p className="text-muted-foreground">
                  Not satisfied? Get a full refund within 30 days, no questions asked.
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Headphones className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">24/7 Support</h3>
                <p className="text-muted-foreground">
                  Get help when you need it with our responsive UK-based support team.
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Zap className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Instant Setup</h3>
                <p className="text-muted-foreground">
                  Get your salon online in minutes with our guided setup process.
                </p>
              </div>
            </div>

            <div className="text-center mt-16">
              <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  14-day free trial
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  No setup fees
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  GDPR compliant
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary to-chart-1">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center text-white">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6">
              Ready to Transform Your Salon?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Join over 2,000 beauty professionals who've chosen BeautyHub to grow their business.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                className="px-8 py-4 text-lg font-semibold"
                onClick={() => {
                  trackEvent('click', 'pricing', 'bottom_cta_trial');
                  window.location.href = '/api/login?redirect=/post-login';
                }}
                data-testid="button-bottom-cta-trial"
              >
                Start Your Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="px-8 py-4 text-lg border-white text-white hover:bg-white hover:text-primary"
                onClick={() => {
                  trackEvent('click', 'pricing', 'bottom_cta_demo');
                  window.location.href = 'mailto:sales@beautyhub.com?subject=Demo Request';
                }}
                data-testid="button-bottom-cta-demo"
              >
                Book a Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ROI Calculator Section */}
      <section className="py-20" data-testid="section-roi-calculator">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Calculate Your Potential ROI
              </h2>
              <p className="text-xl text-muted-foreground">
                See how much revenue you could recover by reducing no-shows and improving efficiency
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="appointments">Monthly Appointments</Label>
                    <Input
                      id="appointments"
                      type="number"
                      value={currentAppointments}
                      onChange={(e) => setCurrentAppointments(Number(e.target.value))}
                      data-testid="input-appointments"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="average-value">Average Appointment Value (£)</Label>
                    <Input
                      id="average-value"
                      type="number"
                      value={averageValue}
                      onChange={(e) => setAverageValue(Number(e.target.value))}
                      data-testid="input-average-value"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="no-show-rate">Current No-Show Rate (%)</Label>
                    <Input
                      id="no-show-rate"
                      type="number"
                      value={noShowRate}
                      onChange={(e) => setNoShowRate(Number(e.target.value))}
                      data-testid="input-no-show-rate"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-primary/5 to-chart-1/5 p-8 rounded-2xl">
                <div className="flex items-center gap-3 mb-6">
                  <Calculator className="h-8 w-8 text-primary" />
                  <h3 className="text-2xl font-bold">Your Potential Savings</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="text-muted-foreground">Monthly Revenue Loss:</span>
                    <span className="font-semibold text-destructive">£{roiData.monthlyLoss}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="text-muted-foreground">Annual Revenue Loss:</span>
                    <span className="font-semibold text-destructive">£{roiData.annualLoss}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-4 bg-green-50 dark:bg-green-900/20 rounded-lg px-4">
                    <span className="font-medium">Potential Annual Recovery:</span>
                    <span className="text-2xl font-bold text-green-600">£{roiData.potentialSavings}</span>
                  </div>
                  
                  <div className="text-center pt-4">
                    <div className="text-3xl font-bold text-primary">{roiData.roiMultiple}x</div>
                    <div className="text-sm text-muted-foreground">Return on Investment</div>
                  </div>
                </div>
                
                <Button 
                  className="w-full mt-6" 
                  size="lg"
                  onClick={() => {
                    trackEvent('click', 'roi_calculator', 'start_trial');
                    window.location.href = '/api/login?redirect=/post-login';
                  }}
                  data-testid="button-roi-start-trial"
                >
                  Start Saving Today
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-muted/30" data-testid="section-testimonials">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Real Results from Real Salon Owners
              </h2>
              <p className="text-xl text-muted-foreground">
                See how BeautyHub has transformed businesses across the UK
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <Card className="relative" data-testid="card-testimonial-1">
                <CardContent className="p-8">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-6 italic">
                    "BeautyHub reduced our no-shows from 25% to 8% in just two months. 
                    That's an extra £2,800 in monthly revenue we were losing before."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <Users className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">Sarah Mitchell</div>
                      <div className="text-sm text-muted-foreground">Owner, Elegance Hair & Beauty</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="relative" data-testid="card-testimonial-2">
                <CardContent className="p-8">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-6 italic">
                    "The analytics showed us our peak times and helped us optimize pricing. 
                    We increased our average appointment value by 30% in six months."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-chart-2/10 rounded-full flex items-center justify-center">
                      <BarChart3 className="h-6 w-6 text-chart-2" />
                    </div>
                    <div>
                      <div className="font-semibold">James Robinson</div>
                      <div className="text-sm text-muted-foreground">Director, Luxe Salon Group</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="relative" data-testid="card-testimonial-3">
                <CardContent className="p-8">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-6 italic">
                    "Managing three locations was chaos before BeautyHub. Now everything runs smoothly 
                    and we've saved 15 hours per week on admin work."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-chart-1/10 rounded-full flex items-center justify-center">
                      <Building2 className="h-6 w-6 text-chart-1" />
                    </div>
                    <div>
                      <div className="font-semibold">Maria Santos</div>
                      <div className="text-sm text-muted-foreground">CEO, Beauty District</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="text-center mt-12">
              <div className="inline-flex items-center gap-2 px-6 py-3 bg-background rounded-full border">
                <Award className="h-5 w-5 text-primary" />
                <span className="font-medium">Trusted by 2,000+ Beauty Professionals</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20" data-testid="section-faq">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Frequently Asked Questions
              </h2>
              <p className="text-xl text-muted-foreground">
                Everything you need to know about pricing, billing, and our service
              </p>
            </div>

            <Accordion type="single" collapsible data-testid="accordion-faq">
              <AccordionItem value="trial">
                <AccordionTrigger className="text-left">
                  How does the 14-day free trial work?
                </AccordionTrigger>
                <AccordionContent>
                  Start your trial instantly - no credit card required. You get full access to all features 
                  for 14 days. If you love it, choose your plan. If not, simply cancel before the trial ends 
                  and you won't be charged anything.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="billing">
                <AccordionTrigger className="text-left">
                  Can I change plans or cancel anytime?
                </AccordionTrigger>
                <AccordionContent>
                  Absolutely! Upgrade or downgrade your plan at any time from your dashboard. 
                  Cancellations take effect at the end of your current billing period. No long-term contracts, 
                  no cancellation fees.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="setup">
                <AccordionTrigger className="text-left">
                  Are there any setup fees or hidden costs?
                </AccordionTrigger>
                <AccordionContent>
                  No setup fees, no hidden costs. The price you see is exactly what you pay. 
                  We include hosting, security, updates, and UK-based support at no extra charge. 
                  Payment processing fees are separate and clearly disclosed.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="payment">
                <AccordionTrigger className="text-left">
                  What payment methods do you accept?
                </AccordionTrigger>
                <AccordionContent>
                  We accept all major UK debit and credit cards, including Visa, Mastercard, and American Express. 
                  Payments are processed securely by Stripe with bank-level encryption. All transactions are in GBP.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="data">
                <AccordionTrigger className="text-left">
                  What happens to my data if I cancel?
                </AccordionTrigger>
                <AccordionContent>
                  Your data remains accessible for 90 days after cancellation. During this time, 
                  you can export your customer information, appointment history, and financial reports. 
                  We can also help you migrate to another system if needed.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="support">
                <AccordionTrigger className="text-left">
                  What kind of support do you provide?
                </AccordionTrigger>
                <AccordionContent>
                  All plans include email support with responses within 24 hours. Professional and Enterprise 
                  customers get priority support. Enterprise customers also get dedicated account management 
                  and phone support. Our UK-based team understands the beauty industry inside out.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="discount">
                <AccordionTrigger className="text-left">
                  Do you offer discounts for annual billing?
                </AccordionTrigger>
                <AccordionContent>
                  Yes! Annual billing saves you 2 months compared to monthly payments. 
                  For example, the Professional plan costs £79/month or £790/year (normally £948). 
                  Annual customers also get priority support and exclusive feature previews.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="locations">
                <AccordionTrigger className="text-left">
                  Can I manage multiple salon locations?
                </AccordionTrigger>
                <AccordionContent>
                  The Enterprise plan is designed for multi-location businesses. You can manage unlimited 
                  locations from one dashboard, with centralized reporting, staff management across sites, 
                  and location-specific branding and pricing.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Enhanced Security & Trust Section */}
      <section className="py-20 bg-muted/30" data-testid="section-enhanced-trust">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Enterprise-Grade Security & Compliance
              </h2>
              <p className="text-xl text-muted-foreground">
                Your data and your customers' data is protected by the highest security standards
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Lock className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold">256-bit SSL Encryption</h3>
                <p className="text-sm text-muted-foreground">Bank-level security for all data transmission</p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold">GDPR Compliant</h3>
                <p className="text-sm text-muted-foreground">Full compliance with UK and EU data protection laws</p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Award className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold">PCI DSS Level 1</h3>
                <p className="text-sm text-muted-foreground">Highest level of payment security certification</p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Banknote className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold">99.9% Uptime SLA</h3>
                <p className="text-sm text-muted-foreground">Guaranteed availability with financial backing</p>
              </div>
            </div>

            <div className="bg-background rounded-2xl p-8 border">
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <Phone className="h-5 w-5 text-primary" />
                    UK Support Team
                  </h4>
                  <p className="text-muted-foreground">Monday - Friday, 9am - 6pm GMT</p>
                  <p className="text-sm">Phone: 0800 123 4567</p>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <Mail className="h-5 w-5 text-primary" />
                    Email Support
                  </h4>
                  <p className="text-muted-foreground">24/7 ticket system</p>
                  <p className="text-sm">support@beautyhub.com</p>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    Contact Support
                  </h4>
                  <p className="text-muted-foreground">Get personalized help with your pricing questions</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      trackEvent('click', 'support', 'contact_support');
                      window.open('mailto:support@beautyhub.com?subject=Support Request&body=Hello, I need assistance with BeautyHub pricing and would like to speak with someone. Please contact me at your earliest convenience.');
                    }}
                    data-testid="button-contact-support"
                  >
                    Contact Support
                  </Button>
                </div>
              </div>
            </div>

            <div className="text-center mt-12">
              <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  30-day money-back guarantee
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  No setup fees ever
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  Data export included
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  UK-based company
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stripe Checkout Modal */}
      <Dialog open={!!checkoutData} onOpenChange={(open) => !open && setCheckoutData(null)}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-stripe-checkout">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              Complete Your Subscription
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCheckoutData(null)}
                data-testid="button-close-checkout"
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          {checkoutData && (
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/20">
                <div className="flex justify-between items-center">
                  <span className="font-medium">{checkoutData.planName} Plan</span>
                  <span className="font-bold">£{checkoutData.amount}/{isAnnual ? 'year' : 'month'}</span>
                </div>
              </div>
              
              <StripeCheckout
                clientSecret={checkoutData.clientSecret}
                onSuccess={() => {
                  setCheckoutData(null);
                  toast({
                    title: "Payment Successful!",
                    description: "Your subscription is now active. Welcome to BeautyHub!",
                  });
                  // Redirect to dashboard on success
                  window.location.href = '/admin-dashboard';
                }}
                onError={(error) => {
                  setCheckoutData(null);
                  toast({
                    title: "Payment Failed",
                    description: error,
                    variant: "destructive",
                  });
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}