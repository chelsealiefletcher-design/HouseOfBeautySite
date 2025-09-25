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
  return (
    <Switch>
      {/* Landing page for everyone */}
      <Route path="/" component={Landing} />
      
      {/* Pricing page */}
      <Route path="/pricing" component={Pricing} />
      
      {/* Public salon website routes */}
      <Route path="/site/:slug" component={PublicSalonHome} />
      <Route path="/site/:slug/services" component={PublicSalonServices} />
      <Route path="/site/:slug/about" component={PublicSalonAbout} />
      <Route path="/site/:slug/booking" component={PublicSalonBooking} />
      
      {/* Development login */}
      {import.meta.env.DEV && (
        <Route path="/dev-login" component={DevLogin} />
      )}
      
      {/* 404 page */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
    </QueryClientProvider>
  );
}

export default App;
