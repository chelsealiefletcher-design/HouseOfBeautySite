import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";

export interface SalonCustomer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  salonId: string;
}

export function useSalonAuth(salonSlug: string | undefined) {
  try {
    // Check if QueryClient is available and salonSlug is provided
    const queryClient = useQueryClient();
    
    if (!queryClient || !salonSlug) {
      return {
        customer: undefined,
        isLoading: false,
        isAuthenticated: false,
        refetch: undefined,
      };
    }

    const { data: customer, isLoading, refetch } = useQuery<SalonCustomer>({
      queryKey: ["/api/salons", salonSlug, "auth", "me"],
      queryFn: getQueryFn({ on401: "returnNull" }),
      retry: false,
    });

    return {
      customer,
      isLoading,
      isAuthenticated: !!customer,
      refetch,
    };
  } catch (error) {
    // Fallback for any React Context issues
    console.warn("Salon auth hook context error, falling back:", error);
    return {
      customer: undefined,
      isLoading: false,
      isAuthenticated: false,
      refetch: undefined,
    };
  }
}