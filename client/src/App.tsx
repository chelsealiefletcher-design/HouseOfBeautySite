import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/hooks/use-analytics";
import { useEffect } from "react";
import { initGA } from "./lib/analytics";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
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
  
  // Track page views when routes change
  useAnalytics();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Switch>
      {/* Public salon website routes - available to everyone */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      
      {/* Development login route - always available in development */}
      {import.meta.env.DEV && (
        <Route path="/dev-login" component={DevLogin} />
      )}
      
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          {import.meta.env.DEV && (
            <Route path="/dev" component={DevLogin} />
          )}
        </>
      ) : (
        <>
          {user?.role === 'super_admin' ? (
            <>
              <Route path="/" component={AdminDashboard} />
              <Route path="/admin/website" component={WebsiteDashboard} />
              <Route path="/admin/websites" component={WebsiteDashboard} />
              <Route path="/admin/website/:salonId/settings" component={WebsiteSettings} />
              <Route path="/admin/websites/:salonId/settings" component={WebsiteSettings} />
              <Route path="/admin/website/:salonId/content" component={WebsiteContent} />
              <Route path="/admin/websites/:salonId/content" component={WebsiteContent} />
            </>
          ) : (
            <Route path="/" component={SalonDashboard} />
          )}
          <Route path="/onboarding" component={SalonOnboarding} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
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
