import { useParams } from "wouter";
import { useEffect } from "react";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { usePublicSalonData, getPageTitle, getPageDescription } from "@/hooks/usePublicSalonData";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, Wifi, RefreshCw } from "lucide-react";

interface PublicSalonHomeProps {
  slug?: string; // Allow prop override for nested routing
}

export function PublicSalonHome({ slug: propSlug }: PublicSalonHomeProps = {}) {
  const params = useParams();
  const slug = propSlug || params.slug;
  
  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
    templateKey,
    prefetchRelatedPages,
  } = usePublicSalonData(slug, "home");

  // Set page title and meta description
  useEffect(() => {
    if (pageData) {
      document.title = getPageTitle(pageData, "home");
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute("content", getPageDescription(pageData, "home"));
      }
    }
  }, [pageData]);

  // Prefetch related pages for better UX
  useEffect(() => {
    if (pageData) {
      const timer = setTimeout(prefetchRelatedPages, 1000);
      return () => clearTimeout(timer);
    }
  }, [pageData, prefetchRelatedPages]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen">
        {/* Hero skeleton */}
        <div className="h-96 bg-gray-200 animate-pulse" data-testid="loading-hero-skeleton" />
        
        {/* Content skeletons */}
        <div className="container mx-auto px-4 py-8 space-y-8">
          <div className="space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-full max-w-lg" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load page";
    const isNetworkError = errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError");
    
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            {isNetworkError ? (
              <Wifi className="w-8 h-8 text-red-600" />
            ) : (
              <AlertCircle className="w-8 h-8 text-red-600" />
            )}
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900" data-testid="error-title">
              {isNetworkError ? "Connection Problem" : "Page Not Available"}
            </h1>
            <p className="text-gray-600" data-testid="error-message">
              {isNetworkError 
                ? "Please check your internet connection and try again."
                : "This salon page is currently unavailable."
              }
            </p>
          </div>
          
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => refetch()}
              variant="outline"
              data-testid="retry-button"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            
            <Button
              onClick={() => window.history.back()}
              variant="secondary"
              data-testid="go-back-button"
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Success state - render template
  if (pageData) {
    return (
      <div className="public-salon-home" data-testid="public-salon-home">
        <TemplateRenderer
          templateKey={templateKey}
          pageData={pageData}
          className="min-h-screen"
        />
      </div>
    );
  }

  // Fallback (shouldn't reach here)
  return null;
}