import { useParams } from "wouter";
import { useEffect } from "react";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { usePublicSalonData } from "@/hooks/usePublicSalonData";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, Wifi, RefreshCw } from "lucide-react";
import { PublicSalonHeader } from "@/components/public/PublicSalonHeader";
import { CartProvider } from "@/components/booking/CartContext";

export function PublicSalonHome() {
  const params = useParams();
  const slug = params.slug;
  
  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
    templateKey,
    prefetchRelatedPages,
  } = usePublicSalonData(slug || "", "home");

  // SEO meta tags are handled by server-side seoInjection middleware
  // No need for client-side override

  // Prefetch related pages for better UX
  useEffect(() => {
    if (pageData) {
      const timer = setTimeout(prefetchRelatedPages, 1000);
      return () => clearTimeout(timer);
    }
  }, [pageData, prefetchRelatedPages]);

  // Enhanced loading state with elegant skeleton design
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100 dark:from-gray-900 dark:to-slate-800">
        {/* Enhanced hero skeleton */}
        <div className="relative h-[70vh] bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 animate-pulse overflow-hidden" data-testid="loading-hero-skeleton">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] animate-shimmer dark:via-gray-500/20" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-6 px-4">
              <Skeleton className="h-12 w-80 mx-auto bg-white/30 dark:bg-gray-600/30" />
              <Skeleton className="h-6 w-96 mx-auto bg-white/20 dark:bg-gray-600/20" />
              <div className="flex gap-4 justify-center">
                <Skeleton className="h-14 w-40 bg-white/25 dark:bg-gray-600/25" />
                <Skeleton className="h-14 w-40 bg-white/15 dark:bg-gray-600/15" />
              </div>
            </div>
          </div>
        </div>
        
        {/* Enhanced content skeletons */}
        <div className="container mx-auto px-4 py-16 space-y-16">
          {/* Services section skeleton */}
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <Skeleton className="h-10 w-64 mx-auto" />
              <Skeleton className="h-6 w-full max-w-2xl mx-auto" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="group">
                  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
                    <Skeleton className="h-48 w-full" />
                    <div className="p-6 space-y-4">
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <div className="flex justify-between items-center pt-2">
                        <Skeleton className="h-5 w-16" />
                        <Skeleton className="h-9 w-24" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Enhanced error state with beautiful design
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load page";
    const isNetworkError = errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError");
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-slate-700 flex items-center justify-center px-4">
        <div className="max-w-lg w-full text-center space-y-8">
          <div className="relative">
            <div className="mx-auto w-24 h-24 bg-gradient-to-br from-red-100 to-orange-100 dark:from-red-900/30 dark:to-orange-900/30 rounded-full flex items-center justify-center shadow-lg">
              {isNetworkError ? (
                <Wifi className="w-12 h-12 text-red-500" />
              ) : (
                <AlertCircle className="w-12 h-12 text-red-500" />
              )}
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full animate-pulse" />
          </div>
          
          <div className="space-y-4">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent" data-testid="error-title">
              {isNetworkError ? "Connection Problem" : "Page Not Available"}
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300" data-testid="error-message">
              {isNetworkError 
                ? "Please check your internet connection and try again."
                : "This salon page is currently unavailable."
              }
            </p>
          </div>
          
          <Alert variant="destructive" className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-700 dark:text-red-400">{errorMessage}</AlertDescription>
          </Alert>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => refetch()}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-200"
              data-testid="retry-button"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            
            <Button
              onClick={() => window.history.back()}
              variant="outline"
              className="border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              data-testid="go-back-button"
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Success state - render template with enhanced wrapper
  if (pageData) {
    return (
      <CartProvider>
        <div className="public-salon-home bg-white dark:bg-gray-900 transition-colors duration-300" data-testid="public-salon-home">
          <PublicSalonHeader 
            salonSlug={slug || ''}
            salonName={pageData.salon.name}
            salonLogo={pageData.salon.logoUrl}
            primaryColor={pageData.salon.primaryColor}
          />
          <TemplateRenderer
          templateKey={templateKey}
          pageData={pageData}
          className="min-h-screen"
          />
        </div>
      </CartProvider>
    );
  }

  // Fallback (shouldn't reach here)
  return null;
}