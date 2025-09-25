import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export function useAuth() {
  try {
    // Check if QueryClient is available
    const queryClient = useQueryClient();
    
    if (!queryClient) {
      // QueryClient context not ready yet
      return {
        user: undefined,
        isLoading: true,
        isAuthenticated: false,
      };
    }

    const { data: user, isLoading } = useQuery<User>({
      queryKey: ["/api/auth/user"],
      queryFn: getQueryFn({ on401: "returnNull" }),
      retry: false,
    });

    return {
      user,
      isLoading,
      isAuthenticated: !!user,
    };
  } catch (error) {
    // Fallback for any React Context issues
    console.warn("Auth hook context error, falling back:", error);
    return {
      user: undefined,
      isLoading: false,
      isAuthenticated: false,
    };
  }
}
