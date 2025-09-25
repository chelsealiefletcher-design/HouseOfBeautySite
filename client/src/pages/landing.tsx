import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  Calendar, 
  Users, 
  CreditCard, 
  BarChart3, 
  Globe, 
  Star, 
  Check, 
  ArrowRight, 
  Clock,
  Zap,
  Shield,
  TrendingUp,
  Phone,
  Mail,
  MapPin,
  Instagram,
  Facebook,
  Twitter,
  Scissors,
  Sparkles,
  UserCheck,
  Building2,
  Target,
  Gauge,
  LogIn
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <nav className="absolute top-0 left-0 right-0 z-50 py-4 px-6">
        <div className="container mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold text-foreground">BeautyHub</span>
            </div>
            
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  trackEvent('click', 'nav', 'view_pricing');
                  window.location.href = '/pricing';
                }}
                data-testid="button-nav-pricing"
                className="text-foreground hover:text-primary"
              >
                Pricing
              </Button>
              
              <Button 
                size="sm"
                onClick={() => {
                  trackEvent('click', 'nav', 'sign_in');
                  window.location.href = '/api/login?redirect=/post-login';
                }}
                data-testid="button-nav-signin"
                className="gap-2"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </nav>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/5 py-20 lg:py-32">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center opacity-10"></div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-6 px-4 py-2" data-testid="badge-announcement">
              🚀 Trusted by 2,000+ Beauty Professionals Across the UK
            </Badge>
            
            <h1 className="text-5xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
              Transform Your 
              <span className="bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent"> Beauty Business</span>
            </h1>
            
            <p className="text-xl lg:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              Stop losing revenue to scheduling chaos, missed appointments, and inefficient operations. 
              BeautyHub is the complete multi-salon platform that turns your beauty business into a profit machine.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <Button 
                size="lg" 
                className="px-8 py-4 text-lg font-semibold"
                onClick={() => {
                  trackEvent('click', 'cta', 'hero_start_trial');
                  window.location.href = '/api/login?redirect=/post-login';
                }}
                data-testid="button-start-trial"
              >
                Start 14-Day Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="px-8 py-4 text-lg"
                onClick={() => {
                  trackEvent('click', 'cta', 'hero_view_pricing');
                  window.location.href = '/pricing';
                }}
                data-testid="button-view-pricing"
              >
                View Pricing
              </Button>
            </div>
            
            <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-muted-foreground">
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
                UK-based support
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem/Solution Section */}
      <section className="py-20 bg-muted/30" data-testid="section-problem-solution">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl font-bold text-foreground mb-6">
                  Are These Beauty Business Nightmares Keeping You Up at Night?
                </h2>
                
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <Clock className="h-4 w-4 text-destructive" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-2">Double Bookings & Scheduling Chaos</h4>
                      <p className="text-muted-foreground">Angry customers, stressed staff, and lost revenue from booking conflicts that could have been prevented.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <TrendingUp className="h-4 w-4 text-destructive" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-2">High No-Show Rates</h4>
                      <p className="text-muted-foreground">30% of your appointments vanish into thin air, costing you thousands in lost revenue every month.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <Users className="h-4 w-4 text-destructive" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-2">Staff Management Headaches</h4>
                      <p className="text-muted-foreground">Juggling schedules, tracking performance, and managing multiple locations drains your energy and profits.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <Building2 className="h-4 w-4 text-destructive" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-2">Outdated Systems Holding You Back</h4>
                      <p className="text-muted-foreground">Paper books, basic websites, and disconnected tools prevent you from scaling your business.</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <div className="bg-gradient-to-br from-primary/10 to-chart-1/10 p-8 rounded-2xl">
                  <h3 className="text-3xl font-bold text-foreground mb-6">
                    What If You Could Automate 90% of This?
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                        <Check className="h-4 w-4 text-green-500" />
                      </div>
                      <span className="font-medium">Zero double bookings with intelligent scheduling</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                        <Check className="h-4 w-4 text-green-500" />
                      </div>
                      <span className="font-medium">Reduce no-shows by 70% with automated reminders</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                        <Check className="h-4 w-4 text-green-500" />
                      </div>
                      <span className="font-medium">Increase revenue by 40% with data-driven insights</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                        <Check className="h-4 w-4 text-green-500" />
                      </div>
                      <span className="font-medium">Scale to multiple locations effortlessly</span>
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full mt-6" 
                    size="lg"
                    onClick={() => {
                      trackEvent('click', 'cta', 'solution_get_started');
                      window.location.href = '/api/login?redirect=/post-login';
                    }}
                    data-testid="button-solution-cta"
                  >
                    Get Started Today
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20" data-testid="section-features">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Everything You Need to Run a Modern Beauty Business
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                From smart booking to payment processing, BeautyHub handles the tech so you can focus on what you do best.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-websites">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <Globe className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Custom Branded Websites</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    Professional websites for each salon location with your branding, online booking, and SEO optimization.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Mobile-responsive design
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Integrated booking system
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Custom domain support
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-booking">
                <CardHeader>
                  <div className="w-12 h-12 bg-chart-2/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-chart-2/20 transition-colors">
                    <Calendar className="h-6 w-6 text-chart-2" />
                  </div>
                  <CardTitle>Smart Booking System</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    AI-powered scheduling that prevents conflicts, optimizes staff time, and maximizes your revenue.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Real-time availability
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Automated reminders
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Waitlist management
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-staff">
                <CardHeader>
                  <div className="w-12 h-12 bg-chart-1/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-chart-1/20 transition-colors">
                    <Users className="h-6 w-6 text-chart-1" />
                  </div>
                  <CardTitle>Staff Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    Track schedules, availability, and performance metrics to optimize your team's productivity.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Schedule management
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Performance tracking
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Commission calculation
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-customers">
                <CardHeader>
                  <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-purple-500/20 transition-colors">
                    <UserCheck className="h-6 w-6 text-purple-500" />
                  </div>
                  <CardTitle>Customer Relationships</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    Build loyalty and increase retention with automated marketing and personalized experiences.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Automated email campaigns
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Loyalty point system
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Customer history tracking
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-payments">
                <CardHeader>
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-green-500/20 transition-colors">
                    <CreditCard className="h-6 w-6 text-green-500" />
                  </div>
                  <CardTitle>Payment Processing</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    Secure, UK-optimized payment processing with industry-leading rates and instant payouts.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      1.4% + 20p per transaction
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Same-day payouts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      PCI compliance included
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-lg transition-all duration-300" data-testid="card-feature-analytics">
                <CardHeader>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-500/20 transition-colors">
                    <BarChart3 className="h-6 w-6 text-blue-500" />
                  </div>
                  <CardTitle>Performance Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    Data-driven insights to optimize pricing, scheduling, and marketing for maximum profitability.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Revenue tracking
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Booking insights
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Staff performance metrics
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-muted/30" data-testid="section-pricing">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Simple, Transparent Pricing That Grows With You
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-6">
                Choose the plan that fits your business size. All plans include 14-day free trial and can be cancelled anytime.
              </p>
              <Button 
                variant="outline" 
                size="lg"
                onClick={() => {
                  trackEvent('click', 'landing', 'view_full_pricing');
                  window.location.href = '/pricing';
                }}
                data-testid="button-view-full-pricing"
                className="mb-8"
              >
                View Complete Pricing & Features
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <Card className="relative" data-testid="card-pricing-starter">
                <CardHeader>
                  <CardTitle className="text-2xl">Starter</CardTitle>
                  <div className="text-4xl font-bold text-foreground">
                    £29
                    <span className="text-lg font-normal text-muted-foreground">/month per salon</span>
                  </div>
                  <p className="text-muted-foreground">Perfect for small salons getting started</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Custom branded website
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Online booking system
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Up to 3 staff members
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Basic analytics
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Email support
                    </li>
                  </ul>
                  <Button 
                    className="w-full" 
                    variant="outline" 
                    onClick={() => {
                      trackEvent('click', 'pricing', 'starter_plan_trial');
                      window.location.href = '/api/login?plan=starter&redirect=/post-login';
                    }}
                    data-testid="button-starter-trial"
                  >
                    Start Free Trial
                  </Button>
                </CardContent>
              </Card>

              <Card className="relative border-primary shadow-lg" data-testid="card-pricing-professional">
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <Badge className="px-4 py-1">Most Popular</Badge>
                </div>
                <CardHeader>
                  <CardTitle className="text-2xl">Professional</CardTitle>
                  <div className="text-4xl font-bold text-foreground">
                    £79
                    <span className="text-lg font-normal text-muted-foreground">/month per salon</span>
                  </div>
                  <p className="text-muted-foreground">Everything you need to scale your business</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Everything in Starter
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Unlimited staff members
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Advanced analytics & reports
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Marketing automation
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Priority phone support
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Custom integrations
                    </li>
                  </ul>
                  <Button 
                    className="w-full" 
                    onClick={() => {
                      trackEvent('click', 'pricing', 'professional_plan_trial');
                      window.location.href = '/api/login?plan=professional&redirect=/post-login';
                    }}
                    data-testid="button-professional-trial"
                  >
                    Start Free Trial
                  </Button>
                </CardContent>
              </Card>

              <Card className="relative" data-testid="card-pricing-enterprise">
                <CardHeader>
                  <CardTitle className="text-2xl">Enterprise</CardTitle>
                  <div className="text-4xl font-bold text-foreground">
                    £149
                    <span className="text-lg font-normal text-muted-foreground">/month per salon</span>
                  </div>
                  <p className="text-muted-foreground">Advanced features for salon chains</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Everything in Professional
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Multi-location dashboard
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Advanced reporting suite
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      White-label options
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Dedicated account manager
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      24/7 priority support
                    </li>
                  </ul>
                  <Button 
                    className="w-full" 
                    variant="outline" 
                    onClick={() => {
                      trackEvent('click', 'pricing', 'enterprise_plan_trial');
                      window.location.href = '/api/login?plan=enterprise&redirect=/post-login';
                    }}
                    data-testid="button-enterprise-trial"
                  >
                    Start Free Trial
                  </Button>
                </CardContent>
              </Card>
            </div>
            
            <div className="text-center mt-12">
              <p className="text-muted-foreground mb-4">
                All plans include payment processing at 1.4% + 20p per transaction
              </p>
              <Button 
                variant="ghost" 
                className="text-primary hover:text-primary/80" 
                onClick={() => {
                  trackEvent('click', 'cta', 'pricing_contact_sales');
                  window.location.href = 'mailto:sales@beautyhub.com?subject=Custom Plan Inquiry&body=Hi, I am interested in a custom plan for my salon business. Please contact me to discuss pricing and features.';
                }}
                data-testid="button-contact-sales"
              >
                Need a custom plan? Contact Sales
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-20" data-testid="section-social-proof">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Trusted by Beauty Professionals Across the UK
              </h2>
              <div className="grid md:grid-cols-4 gap-8 mb-12">
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary mb-2">2,000+</div>
                  <div className="text-muted-foreground">Salons Using BeautyHub</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary mb-2">500K+</div>
                  <div className="text-muted-foreground">Appointments Booked</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary mb-2">£2.5M+</div>
                  <div className="text-muted-foreground">Revenue Processed</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary mb-2">98%</div>
                  <div className="text-muted-foreground">Customer Satisfaction</div>
                </div>
              </div>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <Card className="p-6" data-testid="card-testimonial-1">
                <CardContent className="p-0">
                  <div className="flex items-center gap-2 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-4">
                    "BeautyHub transformed our salon completely. We went from 30% no-shows to just 8%, and our revenue increased by 45% in six months. The automated reminders and booking system are game-changers."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <img 
                      src="https://images.unsplash.com/photo-1494790108755-2616b612b566?auto=format&fit=crop&w=150&q=80" 
                      alt="Sarah Mitchell" 
                      className="w-12 h-12 rounded-full"
                    />
                    <div>
                      <div className="font-semibold">Sarah Mitchell</div>
                      <div className="text-sm text-muted-foreground">Owner, Blush Beauty Salon, Manchester</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6" data-testid="card-testimonial-2">
                <CardContent className="p-0">
                  <div className="flex items-center gap-2 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-4">
                    "Managing three salon locations was a nightmare before BeautyHub. Now I can see everything from one dashboard, and my staff love how easy the scheduling system is to use."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <img 
                      src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80" 
                      alt="James Thompson" 
                      className="w-12 h-12 rounded-full"
                    />
                    <div>
                      <div className="font-semibold">James Thompson</div>
                      <div className="text-sm text-muted-foreground">Director, Elite Hair Group, London</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6" data-testid="card-testimonial-3">
                <CardContent className="p-0">
                  <div className="flex items-center gap-2 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-muted-foreground mb-4">
                    "The customer loyalty features are incredible. We've seen a 60% increase in repeat bookings since implementing the automated marketing campaigns. Our clients love the convenience."
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <img 
                      src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80" 
                      alt="Emma Davis" 
                      className="w-12 h-12 rounded-full"
                    />
                    <div>
                      <div className="font-semibold">Emma Davis</div>
                      <div className="text-sm text-muted-foreground">Founder, The Beauty Lounge, Birmingham</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-muted/30" data-testid="section-faq">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-foreground mb-6">
                Frequently Asked Questions
              </h2>
              <p className="text-xl text-muted-foreground">
                Everything you need to know about BeautyHub
              </p>
            </div>
            
            <Accordion type="single" collapsible className="space-y-4">
              <AccordionItem value="setup" data-testid="faq-setup">
                <AccordionTrigger className="text-left font-semibold">
                  How long does setup take and is there any training provided?
                </AccordionTrigger>
                <AccordionContent>
                  Setup takes less than 24 hours. We provide comprehensive onboarding with dedicated support, video tutorials, and live training sessions. Most salons are fully operational within their first week.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="integration" data-testid="faq-integration">
                <AccordionTrigger className="text-left font-semibold">
                  Can BeautyHub integrate with my existing POS system?
                </AccordionTrigger>
                <AccordionContent>
                  Yes! BeautyHub integrates with popular POS systems including Square, SumUp, and Zettle. We also have APIs for custom integrations. Our support team will help you connect your existing tools.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="contract" data-testid="faq-contract">
                <AccordionTrigger className="text-left font-semibold">
                  Are there any long-term contracts or setup fees?
                </AccordionTrigger>
                <AccordionContent>
                  No setup fees, no long-term contracts. You can cancel anytime with 30 days notice. We believe in earning your business every month with exceptional service and results.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="support" data-testid="faq-support">
                <AccordionTrigger className="text-left font-semibold">
                  What support do you provide and what are your hours?
                </AccordionTrigger>
                <AccordionContent>
                  We provide email, phone, and live chat support. Starter plan gets email support, Professional gets priority phone support, and Enterprise gets 24/7 dedicated support. UK business hours are Monday-Friday 9am-6pm GMT.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="data" data-testid="faq-data">
                <AccordionTrigger className="text-left font-semibold">
                  How secure is my customer data and payment information?
                </AccordionTrigger>
                <AccordionContent>
                  We're PCI DSS compliant and use bank-grade encryption. Customer data is stored securely in UK-based servers compliant with GDPR. We never store payment card details - all payments are processed securely through Stripe.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="migration" data-testid="faq-migration">
                <AccordionTrigger className="text-left font-semibold">
                  Can you help migrate my existing customer and appointment data?
                </AccordionTrigger>
                <AccordionContent>
                  Absolutely! Our migration specialists will transfer your customer data, appointment history, and service information from most booking systems at no extra cost. The process typically takes 2-3 business days.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary/10 to-chart-1/10" data-testid="section-final-cta">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6">
              Ready to Transform Your Beauty Business?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              Join 2,000+ salon owners who've increased their revenue by an average of 40% with BeautyHub. 
              Start your 14-day free trial today - no credit card required.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
              <Button 
                size="lg" 
                className="px-8 py-4 text-lg font-semibold"
                onClick={() => {
                  trackEvent('click', 'cta', 'final_start_trial');
                  window.location.href = '/api/login?redirect=/post-login';
                }}
                data-testid="button-final-trial"
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="px-8 py-4 text-lg"
                onClick={() => {
                  trackEvent('click', 'cta', 'final_book_demo');
                  window.location.href = 'mailto:sales@beautyhub.com?subject=Demo Request&body=Hi, I would like to schedule a demo of BeautyHub for my salon. Please contact me to arrange a convenient time.';
                }}
                data-testid="button-final-demo"
              >
                Book a Demo
              </Button>
              <Button 
                size="lg" 
                variant="ghost"
                className="px-8 py-4 text-lg text-primary hover:text-primary/80"
                onClick={() => {
                  trackEvent('click', 'cta', 'final_contact_sales');
                  window.location.href = 'mailto:sales@beautyhub.com?subject=Sales Inquiry&body=Hi, I am interested in BeautyHub for my salon business. Please contact me to discuss how your platform can help grow my business.';
                }}
                data-testid="button-contact-sales-final"
              >
                Contact Sales
              </Button>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto text-sm text-muted-foreground">
              <div className="flex items-center justify-center gap-2">
                <Shield className="h-4 w-4 text-green-500" />
                14-day free trial
              </div>
              <div className="flex items-center justify-center gap-2">
                <Zap className="h-4 w-4 text-green-500" />
                Setup in 24 hours
              </div>
              <div className="flex items-center justify-center gap-2">
                <UserCheck className="h-4 w-4 text-green-500" />
                UK-based support
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="bg-foreground text-background py-16" data-testid="footer">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-4 gap-8 mb-12">
              <div>
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                    <Scissors className="h-5 w-5 text-background" />
                  </div>
                  <h3 className="text-2xl font-bold">BeautyHub</h3>
                </div>
                <p className="text-background/70 mb-4">
                  The complete multi-salon management platform trusted by 2,000+ beauty professionals across the UK.
                </p>
                <div className="flex gap-4">
                  <Button variant="ghost" size="sm" className="text-background/70 hover:text-background p-2">
                    <Facebook className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-background/70 hover:text-background p-2">
                    <Instagram className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-background/70 hover:text-background p-2">
                    <Twitter className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Product</h4>
                <ul className="space-y-2 text-background/70">
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Features</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Pricing</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Integrations</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">API</Button></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Support</h4>
                <ul className="space-y-2 text-background/70">
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Help Center</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Contact Support</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Training</Button></li>
                  <li><Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">System Status</Button></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Contact</h4>
                <div className="space-y-3 text-background/70">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span>+44 20 7946 0958</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    <span>hello@beautyhub.co.uk</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>London, United Kingdom</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="border-t border-background/20 pt-8 flex flex-col md:flex-row justify-between items-center">
              <div className="text-background/70 text-sm mb-4 md:mb-0">
                © 2024 BeautyHub. All rights reserved.
              </div>
              <div className="flex gap-6 text-sm">
                <Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Privacy Policy</Button>
                <Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Terms of Service</Button>
                <Button variant="ghost" className="p-0 h-auto text-background/70 hover:text-background">Cookie Policy</Button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}