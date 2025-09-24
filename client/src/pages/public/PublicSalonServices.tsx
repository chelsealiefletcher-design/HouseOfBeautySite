import { useParams } from "wouter";
import { useEffect } from "react";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { usePublicSalonData, getPageTitle, getPageDescription } from "@/hooks/usePublicSalonData";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, Wifi, RefreshCw } from "lucide-react";

interface PublicSalonServicesProps {
  slug?: string;
}

export function PublicSalonServices({ slug: propSlug }: PublicSalonServicesProps = {}) {
  const params = useParams();
  const slug = propSlug || params.slug;
  
  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
    templateKey,
  } = usePublicSalonData(slug, "services");

  // Set page title and meta description
  useEffect(() => {
    if (pageData) {
      document.title = getPageTitle(pageData, "services");
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute("content", getPageDescription(pageData, "services"));
      }
    }
  }, [pageData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8 space-y-8">
          <div className="text-center space-y-4">
            <Skeleton className="h-12 w-64 mx-auto" />
            <Skeleton className="h-4 w-full max-w-lg mx-auto" />
          </div>
          
          {/* Services grid skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="border rounded-lg p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-16" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-8 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load services";
    
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Services Unavailable</h1>
            <p className="text-gray-600">
              We're having trouble loading the services. Please try again.
            </p>
          </div>
          
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
          
          <Button
            onClick={() => refetch()}
            variant="outline"
            data-testid="retry-button"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Success state
  if (pageData) {
    return (
      <div className="public-salon-services" data-testid="public-salon-services">
        <TemplateRenderer
          templateKey={templateKey}
          pageData={pageData}
          className="min-h-screen"
        />
      </div>
    );
  }

  return null;
}