import { Switch, Route } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ui/error-boundary";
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
  const { user, isLoading, isAuthenticated } = useAuth();
  
  // Show loading state during authentication check
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center" data-testid="loading-state">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public routes - accessible to everyone */}
      <Route path="/" component={Landing} />
      <Route path="/pricing" component={Pricing} />
      
      {/* Public salon website routes */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      
      {/* Development login (only in development) */}
      {import.meta.env.DEV && (
        <Route path="/dev-login" component={DevLogin} />
      )}
      
      {/* Protected routes - require authentication */}
      {isAuthenticated && (
        <>
          {/* Super admin routes */}
          {user?.role === "super_admin" && (
            <Route path="/admin" component={AdminDashboard} />
          )}
          
          {/* Salon admin routes */}
          {user?.role === "salon_admin" && (
            <>
              <Route path="/onboarding" component={SalonOnboarding} />
              <Route path="/dashboard" component={SalonDashboard} />
              <Route path="/website" component={WebsiteDashboard} />
              <Route path="/website/settings" component={WebsiteSettings} />
              <Route path="/website/content" component={WebsiteContent} />
            </>
          )}
          
          {/* Subscription routes for all authenticated users */}
          <Route path="/subscription/success" component={SubscriptionSuccess} />
          <Route path="/subscription/cancel" component={SubscriptionCancel} />
        </>
      )}
      
      {/* 404 page */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Router />
    </ErrorBoundary>
  );
}

export default App;
