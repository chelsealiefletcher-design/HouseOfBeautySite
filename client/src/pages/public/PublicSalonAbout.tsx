import { useParams } from "wouter";
import { useEffect } from "react";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { usePublicSalonData, getPageTitle, getPageDescription } from "@/hooks/usePublicSalonData";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface PublicSalonAboutProps {
  slug?: string;
}

export function PublicSalonAbout({ slug: propSlug }: PublicSalonAboutProps = {}) {
  const params = useParams();
  const slug = propSlug || params.slug;
  
  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
    templateKey,
  } = usePublicSalonData(slug, "about");

  // Set page title and meta description
  useEffect(() => {
    if (pageData) {
      document.title = getPageTitle(pageData, "about");
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute("content", getPageDescription(pageData, "about"));
      }
    }
  }, [pageData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8 space-y-8">
          <div className="text-center space-y-4">
            <Skeleton className="h-12 w-48 mx-auto" />
            <Skeleton className="h-4 w-full max-w-2xl mx-auto" />
            <Skeleton className="h-4 w-full max-w-xl mx-auto" />
          </div>
          
          {/* Team section skeleton */}
          <div className="space-y-6">
            <Skeleton className="h-8 w-48 mx-auto" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="text-center space-y-4">
                  <Skeleton className="h-24 w-24 rounded-full mx-auto" />
                  <Skeleton className="h-6 w-32 mx-auto" />
                  <Skeleton className="h-4 w-20 mx-auto" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4 mx-auto" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load about page";
    
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Page Unavailable</h1>
            <p className="text-gray-600">
              We're having trouble loading the about page. Please try again.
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
      <div className="public-salon-about" data-testid="public-salon-about">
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