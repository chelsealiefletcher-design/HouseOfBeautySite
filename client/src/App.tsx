import { Switch, Route, Router } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { ContextSafetyWrapper } from "@/components/ContextSafetyWrapper";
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

// Simple loading component
function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center" data-testid="loading-state">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2 text-sm text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

// Main router component with resilient structure
function AppRoutes() {
  const authState = useAuth();
  
  // Handle loading state first
  if (authState.isLoading) {
    return <LoadingScreen />;
  }
  
  const { user, isAuthenticated } = authState;
  
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Landing} />
      <Route path="/pricing" component={Pricing} />
      
      {/* Public salon website routes */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      
      {/* Development login - only in development */}
      <Route path="/dev-login">
        {import.meta.env.DEV ? <DevLogin /> : <NotFound />}
      </Route>
      
      {/* Super admin routes */}
      <Route path="/admin">
        {isAuthenticated && user?.role === "super_admin" ? (
          <AdminDashboard />
        ) : (
          <NotFound />
        )}
      </Route>
      
      {/* Salon admin routes */}
      <Route path="/onboarding">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <SalonOnboarding />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/dashboard">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <SalonDashboard />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/website">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <WebsiteDashboard />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/website/settings">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <WebsiteSettings />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/website/content">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <WebsiteContent />
        ) : (
          <NotFound />
        )}
      </Route>
      
      {/* Subscription routes for authenticated users */}
      <Route path="/subscription/success">
        {isAuthenticated ? <SubscriptionSuccess /> : <NotFound />}
      </Route>
      
      <Route path="/subscription/cancel">
        {isAuthenticated ? <SubscriptionCancel /> : <NotFound />}
      </Route>
      
      {/* 404 page */}
      <Route component={NotFound} />
    </Switch>
  );
}

// Main App component with error boundary
function App() {
  return (
    <Router>
      <ErrorBoundary>
        <ContextSafetyWrapper>
          <AppRoutes />
        </ContextSafetyWrapper>
      </ErrorBoundary>
    </Router>
  );
}

export default App;