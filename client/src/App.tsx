import { Switch, Route, Router } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { ContextSafetyWrapper } from "@/components/ContextSafetyWrapper";
import { ProtectedRoute, RoleRoute, MultiRoleRoute } from "@/components/auth/ProtectedRoute";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Pricing from "@/pages/pricing";
import PostLogin from "@/pages/post-login";
import SubscriptionSuccess from "@/pages/subscription-success";
import SubscriptionCancel from "@/pages/subscription-cancel";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminLogin from "@/pages/admin-login";
import SalonOnboarding from "@/pages/salon-onboarding";
import SalonDashboard from "@/pages/salon-dashboard";
import DevLogin from "@/pages/dev-login";
import WebsiteDashboard from "@/pages/website-dashboard";
import WebsiteSettings from "@/pages/website-settings";
import WebsiteContent from "@/pages/website-content";
import WebsiteAnalytics from "@/pages/website-analytics";
import WebsiteGlobalSettings from "@/pages/website-global-settings";
import StaffManagement from "@/pages/staff-management";
import ServicesManagement from "@/pages/services-management";
import SalonSettings from "@/pages/salon-settings";
import Bookings from "@/pages/bookings";
import Calendar from "@/pages/calendar";
import { 
  PublicSalonHome, 
  PublicSalonServices, 
  PublicSalonAbout, 
  PublicSalonBooking,
  PublicSalonLogin,
  PublicSalonRegister,
  PublicSalonAccount,
  PublicSalonResetPassword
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
  
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Landing} />
      <Route path="/pricing" component={Pricing} />
      
      {/* Public salon website routes - specific routes BEFORE generic ones */}
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      <Route path="/site/:slug/login" component={PublicSalonLogin} />
      <Route path="/site/:slug/register" component={PublicSalonRegister} />
      <Route path="/site/:slug/account" component={PublicSalonAccount} />
      <Route path="/site/:slug/test">
        {() => <div>TEST PAGE WORKS!</div>}
      </Route>
      <Route path="/site/:slug/reset-password" component={PublicSalonResetPassword} />
      
      {/* Generic salon home route - MUST be last to avoid shadowing specific routes */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      
      {/* Authentication flow */}
      <Route path="/post-login" component={PostLogin} />
      
      {/* Onboarding token flow - no authentication required */}
      <Route path="/onboarding/:token" component={SalonOnboarding} />
      
      {/* Development login - only in development */}
      <Route path="/dev-login">
        {import.meta.env.DEV ? <DevLogin /> : <NotFound />}
      </Route>
      
      {/* Admin login - public route */}
      <Route path="/admin/login" component={AdminLogin} />
      
      {/* Super admin routes */}
      <Route path="/admin">
        <RoleRoute role="super_admin">
          <AdminDashboard />
        </RoleRoute>
      </Route>

      <Route path="/admin/website/analytics">
        <RoleRoute role="super_admin">
          <WebsiteAnalytics />
        </RoleRoute>
      </Route>

      <Route path="/admin/website/settings">
        <RoleRoute role="super_admin">
          <WebsiteGlobalSettings />
        </RoleRoute>
      </Route>
      
      {/* Salon admin and staff routes */}
      <Route path="/onboarding">
        <RoleRoute role="salon_admin">
          <SalonOnboarding />
        </RoleRoute>
      </Route>
      
      <Route path="/dashboard">
        <MultiRoleRoute roles={["salon_admin", "staff_member"]}>
          <SalonDashboard />
        </MultiRoleRoute>
      </Route>
      
      <Route path="/website">
        <MultiRoleRoute roles={["salon_admin", "staff_member"]}>
          <WebsiteDashboard />
        </MultiRoleRoute>
      </Route>
      
      <Route path="/website/settings">
        <RoleRoute role="salon_admin">
          <WebsiteSettings />
        </RoleRoute>
      </Route>
      
      <Route path="/website/content">
        <MultiRoleRoute roles={["salon_admin", "staff_member"]}>
          <WebsiteContent />
        </MultiRoleRoute>
      </Route>

      <Route path="/staff">
        <RoleRoute role="salon_admin">
          <StaffManagement />
        </RoleRoute>
      </Route>

      <Route path="/services">
        <RoleRoute role="salon_admin">
          <ServicesManagement />
        </RoleRoute>
      </Route>

      <Route path="/bookings">
        <RoleRoute role="salon_admin">
          <Bookings />
        </RoleRoute>
      </Route>

      <Route path="/calendar">
        <RoleRoute role="salon_admin">
          <Calendar />
        </RoleRoute>
      </Route>

      <Route path="/settings">
        <RoleRoute role="salon_admin">
          <SalonSettings />
        </RoleRoute>
      </Route>
      
      {/* Subscription routes for authenticated users */}
      <Route path="/subscription/success">
        <ProtectedRoute>
          <SubscriptionSuccess />
        </ProtectedRoute>
      </Route>
      
      <Route path="/subscription/cancel">
        <ProtectedRoute>
          <SubscriptionCancel />
        </ProtectedRoute>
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