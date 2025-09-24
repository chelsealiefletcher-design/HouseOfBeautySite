import { Home, RefreshCw, Search, AlertTriangle, WifiOff, ServerCrash, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'wouter';

interface ErrorPageProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  showHomeButton?: boolean;
  showRetryButton?: boolean;
  onRetry?: () => void;
  children?: React.ReactNode;
}

function ErrorPage({ 
  title, 
  description, 
  icon, 
  showHomeButton = true, 
  showRetryButton = false, 
  onRetry,
  children 
}: ErrorPageProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 w-16 h-16 text-muted-foreground flex items-center justify-center">
            {icon}
          </div>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription className="text-base">{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {children}
          
          <div className="flex flex-col gap-2">
            {showRetryButton && onRetry && (
              <Button
                onClick={onRetry}
                className="w-full"
                data-testid="button-retry-error"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            )}
            
            {showHomeButton && (
              <Button
                asChild
                variant={showRetryButton ? "outline" : "default"}
                className="w-full"
                data-testid="button-home-error"
              >
                <Link href="/">
                  <Home className="w-4 h-4 mr-2" />
                  Go Home
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <ErrorPage
      title="Page Not Found"
      description="The page you're looking for doesn't exist or has been moved."
      icon={<Search className="w-full h-full" />}
    >
      <div className="text-sm text-muted-foreground space-y-2">
        <p>Here are some helpful links:</p>
        <div className="flex flex-col gap-1">
          <Button variant="ghost" size="sm" asChild data-testid="link-dashboard">
            <Link href="/">Dashboard</Link>
          </Button>
          <Button variant="ghost" size="sm" asChild data-testid="link-pricing">
            <Link href="/pricing">Pricing</Link>
          </Button>
        </div>
      </div>
    </ErrorPage>
  );
}

export function ServerErrorPage({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorPage
      title="Server Error"
      description="We're experiencing technical difficulties. Our team has been notified and is working on a fix."
      icon={<ServerCrash className="w-full h-full" />}
      showRetryButton
      onRetry={onRetry}
    >
      <div className="text-sm text-muted-foreground">
        <p>Error Code: 500</p>
        <p>If this continues, please contact support.</p>
      </div>
    </ErrorPage>
  );
}

export function OfflinePage() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <ErrorPage
      title="You're Offline"
      description="Please check your internet connection and try again."
      icon={<WifiOff className="w-full h-full" />}
      showRetryButton
      onRetry={handleRetry}
      showHomeButton={false}
    >
      <div className="text-sm text-muted-foreground">
        <p>Some features may not be available while offline.</p>
      </div>
    </ErrorPage>
  );
}

export function UnauthorizedPage() {
  return (
    <ErrorPage
      title="Access Denied"
      description="You don't have permission to access this resource."
      icon={<AlertTriangle className="w-full h-full" />}
    >
      <div className="text-sm text-muted-foreground">
        <p>Please contact your administrator if you believe this is an error.</p>
      </div>
    </ErrorPage>
  );
}

export function RateLimitPage({ retryAfter }: { retryAfter?: number }) {
  const retryTime = retryAfter ? new Date(Date.now() + retryAfter * 1000) : null;
  
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <ErrorPage
      title="Rate Limit Exceeded"
      description="You've made too many requests. Please wait a moment before trying again."
      icon={<Clock className="w-full h-full" />}
      showRetryButton
      onRetry={handleRetry}
    >
      <div className="text-sm text-muted-foreground">
        {retryTime && (
          <p>Try again after: {retryTime.toLocaleTimeString()}</p>
        )}
        <p>This helps us maintain service quality for all users.</p>
      </div>
    </ErrorPage>
  );
}

export function MaintenancePage() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <ErrorPage
      title="Under Maintenance"
      description="We're performing scheduled maintenance. We'll be back shortly."
      icon={<ServerCrash className="w-full h-full" />}
      showRetryButton
      onRetry={handleRetry}
      showHomeButton={false}
    >
      <div className="text-sm text-muted-foreground">
        <p>Expected completion: Usually less than 30 minutes</p>
        <p>Follow us for updates on social media.</p>
      </div>
    </ErrorPage>
  );
}