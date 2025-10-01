import { useState, useEffect } from "react";
import { Switch, Route, Router } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Pricing from "@/pages/pricing";
import SubscriptionSuccess from "@/pages/subscription-success";
import SubscriptionCancel from "@/pages/subscription-cancel";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminSalons from "@/pages/admin-salons";
import AdminLogin from "@/pages/admin-login";
import SalonOnboarding from "@/pages/salon-onboarding";
import SalonDashboard from "@/pages/salon-dashboard";
import StaffManagement from "@/pages/staff-management";
import WebsiteDashboard from "@/pages/website-dashboard";
import WebsiteSettings from "@/pages/website-settings";
import WebsiteContent from "@/pages/website-content";
import PublicStaffLogin from "@/pages/public-staff-login";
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

interface User {
  id: string;
  role: string;
  email: string;
}

// Safe authentication state hook that bypasses context issues
function useSafeAuth() {
  const [authState, setAuthState] = useState({
    user: null as User | null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    let isMounted = true;

    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/user', { 
          credentials: 'include' 
        });
        
        if (isMounted) {
          if (res.ok) {
            const user = await res.json();
            setAuthState({
              user,
              isLoading: false,
              isAuthenticated: true,
            });
          } else {
            setAuthState({
              user: null,
              isLoading: false,
              isAuthenticated: false,
            });
          }
        }
      } catch (error) {
        if (isMounted) {
          setAuthState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
          });
        }
      }
    };

    checkAuth();
    
    return () => {
      isMounted = false;
    };
  }, []);

  return authState;
}

// Loading component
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

// Context-safe routing component
function SafeAppRoutes() {
  const authState = useSafeAuth();
  
  if (authState.isLoading) {
    return <LoadingScreen />;
  }
  
  const { user, isAuthenticated } = authState;
  
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Landing} />
      <Route path="/pricing" component={Pricing} />
      
      {/* Public salon website routes - specific routes BEFORE generic ones */}
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      <Route path="/site/:slug/staff-login" component={PublicStaffLogin} />
      <Route path="/site/:slug/login" component={PublicSalonLogin} />
      <Route path="/site/:slug/register" component={PublicSalonRegister} />
      <Route path="/site/:slug/account" component={PublicSalonAccount} />
      <Route path="/site/:slug/reset-password" component={PublicSalonResetPassword} />
      
      {/* Generic salon home route - MUST be last to avoid shadowing specific routes */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      
      {/* Admin login - public route */}
      <Route path="/admin/login" component={AdminLogin} />
      
      {/* Onboarding route - PUBLIC (no auth required for new salon admins) */}
      <Route path="/onboarding/:token" component={SalonOnboarding} />
      
      {/* Super admin routes */}
      <Route path="/admin">
        {isAuthenticated && user?.role === "super_admin" ? (
          <AdminDashboard />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/admin/salons">
        {isAuthenticated && user?.role === "super_admin" ? (
          <AdminSalons />
        ) : (
          <NotFound />
        )}
      </Route>
      
      {/* Salon admin routes */}
      <Route path="/dashboard">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <SalonDashboard />
        ) : (
          <NotFound />
        )}
      </Route>
      
      <Route path="/staff">
        {isAuthenticated && user?.role === "salon_admin" ? (
          <StaffManagement />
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
      
      {/* Subscription routes */}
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

// Main App component with complete context safety
function SafeApp() {
  const [isContextsReady, setIsContextsReady] = useState(false);

  useEffect(() => {
    // Wait for all contexts to be fully initialized
    const timer = setTimeout(() => {
      setIsContextsReady(true);
    }, 200);
    
    return () => clearTimeout(timer);
  }, []);

  if (!isContextsReady) {
    return <LoadingScreen />;
  }

  return (
    <Router>
      <ErrorBoundary>
        <SafeAppRoutes />
      </ErrorBoundary>
    </Router>
  );
}

export default SafeApp;