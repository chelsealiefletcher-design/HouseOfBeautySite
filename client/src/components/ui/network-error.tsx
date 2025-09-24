import { WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface NetworkErrorProps {
  error: Error;
  onRetry?: () => void;
  showDetails?: boolean;
}

export function NetworkError({ error, onRetry, showDetails = false }: NetworkErrorProps) {
  const isNetworkError = error.message.toLowerCase().includes('network') ||
                         error.message.toLowerCase().includes('fetch') ||
                         error.name === 'NetworkError';

  const getErrorMessage = () => {
    if (isNetworkError) {
      return "Unable to connect to our servers. Please check your internet connection.";
    }

    // Common API error messages
    if (error.message.includes('401')) {
      return "Your session has expired. Please log in again.";
    }
    if (error.message.includes('403')) {
      return "You don't have permission to access this resource.";
    }
    if (error.message.includes('404')) {
      return "The requested resource was not found.";
    }
    if (error.message.includes('429')) {
      return "Too many requests. Please wait a moment before trying again.";
    }
    if (error.message.includes('500')) {
      return "Our servers are experiencing issues. Please try again later.";
    }
    if (error.message.includes('503')) {
      return "Service is temporarily unavailable. We're working to restore it.";
    }

    return "Something went wrong. Please try again.";
  };

  const getErrorIcon = () => {
    if (isNetworkError) {
      return <WifiOff className="w-5 h-5" />;
    }
    return <AlertTriangle className="w-5 h-5" />;
  };

  return (
    <Alert className="border-destructive">
      <div className="flex items-start gap-3">
        <div className="text-destructive mt-0.5">
          {getErrorIcon()}
        </div>
        <div className="flex-1 space-y-3">
          <AlertDescription className="text-sm">
            {getErrorMessage()}
          </AlertDescription>
          
          {showDetails && import.meta.env.DEV && (
            <details className="mt-2">
              <summary className="text-xs cursor-pointer text-muted-foreground mb-1">
                Technical details
              </summary>
              <code className="text-xs bg-muted p-2 rounded block">
                {error.message}
              </code>
            </details>
          )}
          
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="flex items-center gap-2"
              data-testid="button-retry-network"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
          )}
        </div>
      </div>
    </Alert>
  );
}

interface OfflineMessageProps {
  className?: string;
}

export function OfflineMessage({ className }: OfflineMessageProps) {
  return (
    <Alert className={className}>
      <WifiOff className="w-4 h-4" />
      <AlertDescription>
        You're currently offline. Some features may not be available.
      </AlertDescription>
    </Alert>
  );
}

export function ServiceUnavailable() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 w-12 h-12 text-muted-foreground">
            <WifiOff className="w-full h-full" />
          </div>
          <CardTitle>Service Unavailable</CardTitle>
          <CardDescription>
            We're experiencing technical difficulties. Please try again in a few minutes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => window.location.reload()}
            className="w-full"
            data-testid="button-reload-service"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Page
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}