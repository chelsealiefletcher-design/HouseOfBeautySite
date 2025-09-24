import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { FullPageLoading, NetworkStatus } from "@/components/ui/loading-states";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/hooks/use-analytics";
import { useEffect, useState } from "react";
import { initGA } from "./lib/analytics";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Pricing from "@/pages/pricing";
import SubscriptionSuccess from "@/pages/subscription-success";
import SubscriptionCancel from "@/pages/subscription-cancel";
import AdminDashboard from "@/pages/admin-dashboard";
import SalonOnboarding from "@/pages/salon-onboarding";
import SalonDashboard from "@/pages/salon-dashboard";
import DevLogin from "@/pages/dev-login";
import WebsiteDashboard from "@/pages/website-dashboard";
import WebsiteSettings from "@/pages/website-settings";
import WebsiteContent from "@/pages/website-content";
import { 
  PublicSalonHome, 
  PublicSalonServices, 
  PublicSalonAbout, 
  PublicSalonBooking 
} from "@/pages/public";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  // Track page views when routes change
  useAnalytics();

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isLoading) {
    return <FullPageLoading text="Loading your workspace..." showLogo />;
  }

  return (
    <>
      <NetworkStatus isOnline={isOnline} />
      <Switch>
        {/* Public salon website routes - available to everyone */}
        <ErrorBoundary resetKeys={['public-routes']}>
          <Route path="/site/:slug" component={PublicSalonHome} />
          <Route path="/site/:slug/services" component={PublicSalonServices} />
          <Route path="/site/:slug/about" component={PublicSalonAbout} />
          <Route path="/site/:slug/booking" component={PublicSalonBooking} />
        </ErrorBoundary>
        
        {/* Pricing page - available to everyone */}
        <ErrorBoundary resetKeys={['pricing']}>
          <Route path="/pricing" component={Pricing} />
        </ErrorBoundary>
        
        {/* Subscription flow pages - available to everyone */}
        <ErrorBoundary resetKeys={['subscription']}>
          <Route path="/subscription/success" component={SubscriptionSuccess} />
          <Route path="/subscription/cancel" component={SubscriptionCancel} />
        </ErrorBoundary>
        
        {/* Development login route - always available in development */}
        {import.meta.env.DEV && (
          <ErrorBoundary resetKeys={['dev-login']}>
            <Route path="/dev-login" component={DevLogin} />
          </ErrorBoundary>
        )}
        
        {!isAuthenticated ? (
          <ErrorBoundary resetKeys={['unauthenticated']}>
            <Route path="/" component={Landing} />
            {import.meta.env.DEV && (
              <Route path="/dev" component={DevLogin} />
            )}
          </ErrorBoundary>
        ) : (
          <ErrorBoundary resetKeys={['authenticated', user?.id || 'no-user', user?.role || 'no-role']}>
            {user?.role === 'super_admin' ? (
              <ErrorBoundary resetKeys={['admin-routes']}>
                <Route path="/" component={AdminDashboard} />
                <Route path="/admin/website" component={WebsiteDashboard} />
                <Route path="/admin/websites" component={WebsiteDashboard} />
                <Route path="/admin/website/:salonId/settings" component={WebsiteSettings} />
                <Route path="/admin/websites/:salonId/settings" component={WebsiteSettings} />
                <Route path="/admin/website/:salonId/content" component={WebsiteContent} />
                <Route path="/admin/websites/:salonId/content" component={WebsiteContent} />
              </ErrorBoundary>
            ) : (
              <ErrorBoundary resetKeys={['salon-dashboard', user?.salonId || 'no-salon']}>
                <Route path="/" component={SalonDashboard} />
              </ErrorBoundary>
            )}
            <ErrorBoundary resetKeys={['onboarding']}>
              <Route path="/onboarding" component={SalonOnboarding} />
            </ErrorBoundary>
          </ErrorBoundary>
        )}
        
        <ErrorBoundary resetKeys={['not-found']}>
          <Route component={NotFound} />
        </ErrorBoundary>
      </Switch>
    </>
  );
}

function App() {
  // Initialize Google Analytics when app loads
  useEffect(() => {
    // Verify required environment variable is present
    if (!import.meta.env.VITE_GA_MEASUREMENT_ID) {
      console.warn('Missing required Google Analytics key: VITE_GA_MEASUREMENT_ID');
    } else {
      initGA();
      console.log('Google Analytics initialized with measurement ID:', import.meta.env.VITE_GA_MEASUREMENT_ID);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
