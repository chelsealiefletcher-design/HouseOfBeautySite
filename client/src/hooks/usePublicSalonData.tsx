import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { apiRequest } from "@/lib/queryClient";
import type { PageData } from "@/components/templates/TemplateRegistry";

// Helper function to resolve API path based on page type
function resolvePath(slug: string, pageType: "home" | "services" | "about" | "booking" | "custom", pageSlug?: string): string {
  switch (pageType) {
    case "home":
      return `/api/public/site/${slug}`;
    case "services":
      return `/api/public/site/${slug}/services`;
    case "about":
      return `/api/public/site/${slug}/about`;
    case "booking":
      return `/api/public/site/${slug}/booking`;
    case "custom":
      return `/api/public/site/${slug}/page/${pageSlug}`;
    default:
      return `/api/public/site/${slug}`;
  }
}

// Helper function to get stale time based on page type (optimized)
function getStaleTime(pageType: "home" | "services" | "about" | "booking" | "custom"): number {
  switch (pageType) {
    case "booking":
      return 1 * 60 * 1000; // 1 minute for booking data (more dynamic)
    case "services":
      return 3 * 60 * 1000; // 3 minutes for services (pricing may change)
    case "home":
      return 8 * 60 * 1000; // 8 minutes for homepage (less dynamic)
    case "about":
      return 10 * 60 * 1000; // 10 minutes for about page (rarely changes)
    case "custom":
    default:
      return 5 * 60 * 1000; // 5 minutes for custom pages
  }
}

// Helper function to get garbage collection time
function getGcTime(pageType: "home" | "services" | "about" | "booking" | "custom"): number {
  switch (pageType) {
    case "booking":
      return 3 * 60 * 1000; // 3 minutes
    case "services":
      return 8 * 60 * 1000; // 8 minutes
    case "home":
      return 15 * 60 * 1000; // 15 minutes
    case "about":
      return 20 * 60 * 1000; // 20 minutes
    case "custom":
    default:
      return 10 * 60 * 1000; // 10 minutes
  }
}

// Base API function for public salon endpoints
async function fetchPublicSalonData(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

// Pure function to transform data based on page type
function processPageData(data: any, pageType: "home" | "services" | "about" | "booking" | "custom"): PageData {
  if (!data) {
    return {
      salon: {
        id: "",
        name: "",
        slug: ""
      },
      site: undefined,
      pages: [],
      seo: {},
    };
  }

  // Base page data structure
  const basePageData: PageData = {
    salon: data.salon || {
      id: "",
      name: "",
      slug: ""
    },
    site: data.site || undefined,
    pages: data.pages || [],
    seo: { 
      ...(data.seo || {}), 
      pageName: pageType 
    },
  };

  // Add page-specific data
  switch (pageType) {
    case "home":
      return {
        ...basePageData,
        featuredServices: data.featuredServices || [],
        sections: data.sections || [],
      };
    
    case "services":
      return {
        ...basePageData,
        featuredServices: data.services || [],
        sections: data.sections || [],
      };
    
    case "about":
      return {
        ...basePageData,
        staff: data.staff || [],
        sections: data.aboutPage?.sections || [],
      };
    
    case "booking":
      return {
        ...basePageData,
        featuredServices: data.services || [],
        staff: data.staff || [],
        sections: data.sections || [],
      };
    
    case "custom":
      return {
        ...basePageData,
        sections: data.sections || [],
      };
    
    default:
      return basePageData;
  }
}


// Main hook that combines all salon data and transforms it for template rendering
export function usePublicSalonData(slug: string, pageType: "home" | "services" | "about" | "booking" | "custom" = "home", pageSlug?: string) {
  const queryClient = useQueryClient();
  
  // Optimized React Query configuration with enhanced caching
  const query = useQuery({
    queryKey: ["public-salon", slug, pageType, pageSlug],
    queryFn: () => fetchPublicSalonData(resolvePath(slug, pageType, pageSlug)),
    enabled: !!slug && (pageType !== "custom" || !!pageSlug),
    staleTime: getStaleTime(pageType),
    gcTime: getGcTime(pageType),
    retry: 2,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true, // Refetch when coming back online
    refetchInterval: false,
  });

  // FIXED: Pure data transformation using useMemo (no hooks called inside)
  const pageData: PageData | undefined = useMemo(() => {
    if (!query.data) return undefined;
    return processPageData(query.data, pageType);
  }, [query.data, pageType]);

  // Prefetch related pages for better UX
  const prefetchRelatedPages = useMemo(() => {
    if (!slug) return () => {};
    
    return () => {
      // Prefetch common pages
      if (pageType !== "home") {
        queryClient.prefetchQuery({
          queryKey: ["public-salon", slug, "home"],
          queryFn: () => fetchPublicSalonData(`/api/public/site/${slug}`),
          staleTime: 5 * 60 * 1000,
        });
      }
      
      if (pageType !== "services") {
        queryClient.prefetchQuery({
          queryKey: ["public-salon", slug, "services"],
          queryFn: () => fetchPublicSalonData(`/api/public/site/${slug}/services`),
          staleTime: 5 * 60 * 1000,
        });
      }
      
      if (pageType !== "booking") {
        queryClient.prefetchQuery({
          queryKey: ["public-salon", slug, "booking"],
          queryFn: () => fetchPublicSalonData(`/api/public/site/${slug}/booking`),
          staleTime: 2 * 60 * 1000,
        });
      }
    };
  }, [slug, pageType, queryClient]);

  return {
    // Query state
    data: pageData,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isSuccess: query.isSuccess,
    
    // Additional data
    rawData: query.data,
    
    // Utilities
    refetch: query.refetch,
    prefetchRelatedPages,
    
    // Template data
    templateKey: pageData?.site?.templateKey || "default",
    theme: pageData?.site?.theme,
    navigation: pageData?.site?.navigation,
    footer: pageData?.site?.footer,
  };
}

// Hook for creating bookings (public booking submission)
export function useCreatePublicBooking(slug: string) {
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: async (bookingData: any) => {
      return apiRequest(`/api/public/site/${slug}/booking`, {
        method: "POST",
        body: JSON.stringify(bookingData),
      });
    },
    onSuccess: () => {
      // Invalidate booking-related queries
      queryClient.invalidateQueries({
        queryKey: ["public-salon", slug, "booking"],
      });
    },
  });
  
  return {
    createBooking: mutation.mutate,
    createBookingAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
    isSuccess: mutation.isSuccess,
    reset: mutation.reset,
  };
}

// Hook for creating multi-treatment bookings (public multi-treatment booking submission)
export function useCreatePublicMultiTreatmentBooking(slug: string) {
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: async ({ cartData, customerData }: { cartData: any[], customerData: any }) => {
      return apiRequest(`/api/public/site/${slug}/multi-booking`, {
        method: "POST",
        body: JSON.stringify({ cartData, customerData }),
      });
    },
    onSuccess: () => {
      // Invalidate booking-related queries
      queryClient.invalidateQueries({
        queryKey: ["public-salon", slug, "booking"],
      });
    },
  });
  
  return {
    createMultiTreatmentBooking: mutation.mutate,
    createMultiTreatmentBookingAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
    isSuccess: mutation.isSuccess,
    reset: mutation.reset,
  };
}

// Hook for managing loading states and errors
export function usePublicSalonStatus(slug: string, pageType: string) {
  const { isLoading, isError, error } = usePublicSalonData(slug, pageType as any);
  
  return {
    isLoading,
    isError,
    error,
    
    // Error handling utilities
    getErrorMessage: () => {
      if (!isError || !error) return "";
      
      if (error instanceof Error) {
        return error.message;
      }
      
      return "An unexpected error occurred";
    },
    
    // Retry function
    retry: () => {
      // Implemented in the main hook
    },
  };
}

// Utility function to get page title from data
export function getPageTitle(pageData: PageData | undefined, pageType: string): string {
  if (!pageData) return "Loading...";
  
  const salonName = pageData.salon?.name || "Salon";
  
  switch (pageType) {
    case "home":
      return pageData.seo?.title || salonName;
    case "services":
      return pageData.seo?.title || `Services - ${salonName}`;
    case "about":
      return pageData.seo?.title || `About - ${salonName}`;
    case "booking":
      return pageData.seo?.title || `Book Appointment - ${salonName}`;
    default:
      return pageData.seo?.title || salonName;
  }
}

// Utility function to get page description
export function getPageDescription(pageData: PageData | undefined, pageType: string): string {
  if (!pageData) return "";
  
  return pageData.seo?.description || pageData.salon?.description || "";
}