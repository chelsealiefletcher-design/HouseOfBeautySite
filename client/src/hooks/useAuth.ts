import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export function useAuth() {
  try {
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
    // Fallback for React Context issues during initialization
    console.warn("Auth hook context error, falling back:", error);
    return {
      user: undefined,
      isLoading: false,
      isAuthenticated: false,
    };
  }
}
