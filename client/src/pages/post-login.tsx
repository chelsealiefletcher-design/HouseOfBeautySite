import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { User, Shield, Building, Users } from 'lucide-react';

// Icon mapping for different roles
const roleIcons = {
  super_admin: Shield,
  salon_admin: Building,
  staff_member: Users,
  customer: User,
};

// Default routes for each role
const roleRoutes = {
  super_admin: '/admin',
  salon_admin: '/dashboard',
  staff_member: '/dashboard',
  customer: '/',
};

// Role display names
const roleNames = {
  super_admin: 'Platform Administrator',
  salon_admin: 'Salon Owner',
  staff_member: 'Staff Member',
  customer: 'Customer',
};

export default function PostLogin() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Wait for auth to complete
    if (isLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated || !user) {
      window.location.href = '/api/login';
      return;
    }

    // Check if there's a stored redirect URL in localStorage (for client-side storage)
    const storedRedirect = localStorage.getItem('redirectAfterLogin');
    if (storedRedirect) {
      localStorage.removeItem('redirectAfterLogin');
      setLocation(storedRedirect);
      return;
    }

    // Check URL params for redirect
    const urlParams = new URLSearchParams(window.location.search);
    const redirectParam = urlParams.get('redirect');
    if (redirectParam && redirectParam !== '/post-login') {
      setLocation(redirectParam);
      return;
    }

    // Default role-based routing
    const defaultRoute = roleRoutes[user.role as keyof typeof roleRoutes] || '/';
    
    // For salon admins, check if they need onboarding
    if (user.role === 'salon_admin') {
      // You might want to check if they have completed onboarding
      // For now, we'll assume they go to dashboard
      setLocation('/dashboard');
      return;
    }

    // Redirect to appropriate default route
    setLocation(defaultRoute);
  }, [user, isLoading, isAuthenticated, setLocation]);

  // Show loading state
  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Signing you in...</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
              <p className="text-sm text-muted-foreground text-center">
                Please wait while we verify your credentials
              </p>
            </div>
            <Progress value={66} className="w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show role-specific loading state while redirecting
  const IconComponent = roleIcons[user.role as keyof typeof roleIcons] || User;
  const roleName = roleNames[user.role as keyof typeof roleNames] || 'User';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <IconComponent className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-xl">Welcome back!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <p className="font-medium">{user.firstName} {user.lastName}</p>
            <p className="text-sm text-muted-foreground">{roleName}</p>
            <p className="text-sm text-muted-foreground">
              Redirecting you to your dashboard...
            </p>
          </div>
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
          <Progress value={100} className="w-full" />
        </CardContent>
      </Card>
    </div>
  );
}