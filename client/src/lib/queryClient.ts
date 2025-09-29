import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    
    // Try to parse JSON error response
    try {
      const errorData = JSON.parse(text);
      // Extract the actual error message from the response
      const errorMessage = errorData.error || errorData.message || text;
      throw new Error(errorMessage);
    } catch {
      // If JSON parsing fails, use the raw text
      throw new Error(`${res.status}: ${text}`);
    }
  }
}

export async function apiRequest(
  url: string,
  options?: {
    method?: string;
    body?: string;
    headers?: Record<string, string>;
  }
): Promise<any> {
  const res = await fetch(url, {
    method: options?.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    body: options?.body,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return await res.json();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

// Enhanced QueryClient configuration for better performance
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes default stale time
      gcTime: 10 * 60 * 1000, // 10 minutes garbage collection time  
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors except 429 (rate limit)
        if (error?.message?.includes('4') && !error?.message?.includes('429')) {
          return false;
        }
        return failureCount < 2; // Retry up to 2 times for other errors
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    },
    mutations: {
      retry: (failureCount, error: any) => {
        // Don't retry mutations on client errors
        if (error?.message?.includes('4')) {
          return false;
        }
        return failureCount < 1; // Retry mutations only once
      },
    },
  },
});

// Performance monitoring for React Query
if (typeof window !== 'undefined') {
  let queryMetrics = {
    cacheHits: 0,
    cacheMisses: 0,
    totalQueries: 0,
    backgroundFetches: 0,
  };

  // Track cache performance
  queryClient.getQueryCache().subscribe((event) => {
    if (event?.type === 'added') {
      queryMetrics.totalQueries++;
    }
    
    if (event?.type === 'updated' && event?.query) {
      const query = event.query;
      const state = query.state;
      if (state.dataUpdatedAt > 0) {
        if (state.fetchStatus === 'fetching' && state.data !== undefined) {
          queryMetrics.backgroundFetches++;
        } else if (state.data !== undefined) {
          queryMetrics.cacheHits++;
        }
      } else if (state.fetchStatus === 'fetching') {
        queryMetrics.cacheMisses++;
      }
    }
  });

  // Expose metrics for debugging
  (window as any).__REACT_QUERY_METRICS__ = queryMetrics;
  
  // Log metrics periodically in development
  if (import.meta.env.DEV) {
    setInterval(() => {
      const hitRate = queryMetrics.totalQueries > 0 
        ? (queryMetrics.cacheHits / (queryMetrics.cacheHits + queryMetrics.cacheMisses)) * 100 
        : 0;
      console.log('📊 React Query Performance:', {
        ...queryMetrics,
        hitRate: `${hitRate.toFixed(1)}%`
      });
    }, 60000); // Log every minute in development
  }
}
