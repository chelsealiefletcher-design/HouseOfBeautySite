import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { trackEvent } from "@/lib/analytics";
import { 
  XCircle, 
  ArrowLeft, 
  CreditCard, 
  MessageCircle,
  Phone
} from "lucide-react";

export default function SubscriptionCancel() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // Track payment cancellation
    trackEvent('conversion', 'subscription', 'cancelled');
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Please log in to continue.</p>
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
          {/* Cancel Header */}
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-orange-600 dark:text-orange-400" />
            </div>
            
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Payment Cancelled
            </h1>
            
            <p className="text-xl text-muted-foreground mb-6">
              Your subscription payment was cancelled. Don't worry - no charges were made to your account.
            </p>

            <Badge variant="secondary" className="px-4 py-2 text-lg">
              <XCircle className="w-4 h-4 mr-2" />
              No Payment Processed
            </Badge>
          </div>

          {/* What Happened */}
          <Card className="mb-8" data-testid="card-cancellation-info">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" />
                What Happened?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Your payment process was interrupted or cancelled. This could happen for several reasons:
                </p>
                <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                  <li>You chose to cancel the payment</li>
                  <li>Your payment method was declined</li>
                  <li>There was a technical issue during processing</li>
                  <li>You closed the payment window</li>
                </ul>
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    Good news: No charges were made to your account, and you can try again whenever you're ready.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Options */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>What Would You Like to Do?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  className="w-full justify-start"
                  onClick={() => {
                    trackEvent('click', 'subscription_cancel', 'try_again');
                    window.location.href = '/pricing';
                  }}
                  data-testid="button-try-again"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Try Payment Again
                </Button>
                
                <Button 
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    trackEvent('click', 'subscription_cancel', 'view_plans');
                    window.location.href = '/pricing';
                  }}
                  data-testid="button-view-plans"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  View All Plans
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Help & Support */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-primary" />
                Need Help?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  If you're experiencing issues with payment or have questions about our plans, we're here to help:
                </p>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  <Button 
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      trackEvent('click', 'subscription_cancel', 'contact_support');
                      window.location.href = 'mailto:support@beautyhub.com?subject=Payment Issue - Need Help';
                    }}
                    data-testid="button-email-support"
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Email Support
                  </Button>
                  
                  <Button 
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      trackEvent('click', 'subscription_cancel', 'book_demo');
                      window.location.href = 'mailto:sales@beautyhub.com?subject=Demo Request - Payment Questions';
                    }}
                    data-testid="button-book-demo"
                  >
                    <Phone className="mr-2 h-4 w-4" />
                    Book a Demo
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Alternative Options */}
          <div className="text-center pt-8 border-t">
            <h3 className="font-semibold mb-4">Still Want to Explore BeautyHub?</h3>
            <p className="text-sm text-muted-foreground mb-6">
              You can still access our free features and see how BeautyHub works for your salon.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                variant="ghost"
                onClick={() => {
                  trackEvent('click', 'subscription_cancel', 'explore_free');
                  window.location.href = '/';
                }}
                data-testid="button-explore-free"
              >
                Explore Free Features
              </Button>
              
              <Button 
                variant="ghost"
                onClick={() => {
                  trackEvent('click', 'subscription_cancel', 'learn_more');
                  window.location.href = '/pricing';
                }}
                data-testid="button-learn-more"
              >
                Learn More About Plans
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}