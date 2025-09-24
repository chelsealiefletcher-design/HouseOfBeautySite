import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { trackEvent } from "@/lib/analytics";
import { 
  CheckCircle, 
  Crown, 
  ArrowRight,
  Calendar,
  Users,
  Zap
} from "lucide-react";

export default function SubscriptionSuccess() {
  const { user, isAuthenticated } = useAuth();

  // Fetch user's subscription status to show current plan
  const { data: subscriptionStatus } = useQuery({
    queryKey: ['/api/subscription-status'],
    enabled: isAuthenticated
  });

  useEffect(() => {
    // Track successful subscription
    trackEvent('conversion', 'subscription', 'success');
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Please log in to view your subscription status.</p>
            <Button 
              className="mt-4"
              onClick={() => window.location.href = '/api/login'}
              data-testid="button-login"
            >
              Log In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-2xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
            
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Welcome to BeautyHub! 🎉
            </h1>
            
            <p className="text-xl text-muted-foreground mb-6">
              Your subscription has been successfully activated. You're now ready to transform your salon business!
            </p>

            <Badge variant="secondary" className="px-4 py-2 text-lg">
              <Crown className="w-4 h-4 mr-2" />
              Payment Successful
            </Badge>
          </div>

          {/* Subscription Details */}
          <Card className="mb-8" data-testid="card-subscription-details">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Your Active Subscription
              </CardTitle>
            </CardHeader>
            <CardContent>
              {subscriptionStatus ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Plan:</span>
                    <span className="text-primary font-semibold">{(subscriptionStatus as any).planName || 'Professional Plan'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Status:</span>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Billing:</span>
                    <span>{(subscriptionStatus as any).interval || 'monthly'}</span>
                  </div>
                  {(subscriptionStatus as any).nextBilling && (
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Next Billing:</span>
                      <span>{new Date((subscriptionStatus as any).nextBilling).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Loading subscription details...</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                What's Next?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">1</div>
                  <div>
                    <h4 className="font-medium">Set up your salon profile</h4>
                    <p className="text-sm text-muted-foreground">Complete your salon information and add your services</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">2</div>
                  <div>
                    <h4 className="font-medium">Add your staff members</h4>
                    <p className="text-sm text-muted-foreground">Invite your team and set their schedules</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">3</div>
                  <div>
                    <h4 className="font-medium">Launch your online booking</h4>
                    <p className="text-sm text-muted-foreground">Start accepting bookings from your customers</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg"
              onClick={() => {
                trackEvent('click', 'subscription_success', 'goto_dashboard');
                window.location.href = user?.role === 'super_admin' ? '/admin-dashboard' : '/salon-dashboard';
              }}
              data-testid="button-goto-dashboard"
            >
              Go to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            
            <Button 
              variant="outline"
              size="lg"
              onClick={() => {
                trackEvent('click', 'subscription_success', 'setup_salon');
                window.location.href = '/onboarding';
              }}
              data-testid="button-setup-salon"
            >
              <Users className="mr-2 h-4 w-4" />
              Set Up Salon
            </Button>
          </div>

          {/* Support */}
          <div className="text-center mt-12 pt-8 border-t">
            <p className="text-sm text-muted-foreground mb-4">
              Need help getting started? Our team is here to help!
            </p>
            <Button 
              variant="ghost"
              onClick={() => {
                trackEvent('click', 'subscription_success', 'contact_support');
                window.location.href = 'mailto:support@beautyhub.com?subject=New Subscription - Setup Help';
              }}
              data-testid="button-contact-support"
            >
              Contact Support
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}