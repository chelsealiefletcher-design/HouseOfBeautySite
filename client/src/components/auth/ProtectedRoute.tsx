import { useAuth } from '@/hooks/useAuth';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'super_admin' | 'salon_admin' | 'staff_member' | 'customer';
  fallback?: React.ReactNode;
}

export function ProtectedRoute({ children, requiredRole, fallback }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location] = useLocation();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    window.location.href = `/api/login?redirect=${encodeURIComponent(location)}`;
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Check role-based access if required
  if (requiredRole && user.role !== requiredRole) {
    // Show 403 page for role mismatch
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <CardTitle className="text-xl">Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-muted-foreground">
              You don't have permission to access this page. 
              {requiredRole && (
                <span className="block mt-2 text-sm">
                  Required role: <span className="font-medium">{requiredRole.replace('_', ' ')}</span>
                </span>
              )}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button 
                variant="outline" 
                onClick={() => window.history.back()}
                className="flex items-center gap-2"
                data-testid="button-go-back"
              >
                <ArrowLeft className="w-4 h-4" />
                Go Back
              </Button>
              <Button 
                onClick={() => window.location.href = '/'}
                data-testid="button-go-home"
              >
                Go Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render fallback if provided and role doesn't match
  if (fallback && requiredRole && user.role !== requiredRole) {
    return <>{fallback}</>;
  }

  // Render children if all checks pass
  return <>{children}</>;
}

// Convenience component for role-specific protection
export function RoleRoute({ children, role, fallback }: { 
  children: React.ReactNode; 
  role: 'super_admin' | 'salon_admin' | 'staff_member' | 'customer';
  fallback?: React.ReactNode;
}) {
  return (
    <ProtectedRoute requiredRole={role} fallback={fallback}>
      {children}
    </ProtectedRoute>
  );
}

// Higher-order component for wrapping pages
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole?: 'super_admin' | 'salon_admin' | 'staff_member' | 'customer'
) {
  return function AuthenticatedComponent(props: P) {
    return (
      <ProtectedRoute requiredRole={requiredRole}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
}