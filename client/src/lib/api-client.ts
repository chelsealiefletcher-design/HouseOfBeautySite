import { useEnhancedToast } from '@/components/ui/enhanced-toast';

export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: {
    code?: string;
    details?: any;
    timestamp?: string;
    requestId?: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: any,
    public requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Enhanced fetch wrapper with error handling and loading states
export async function apiRequest<T = any>(
  url: string,
  options: RequestInit & {
    showSuccessToast?: boolean;
    showErrorToast?: boolean;
    successMessage?: string;
  } = {}
): Promise<T> {
  const {
    showSuccessToast = false,
    showErrorToast = true,
    successMessage,
    ...fetchOptions
  } = options;

  // Add common headers
  const headers = {
    'Content-Type': 'application/json',
    ...fetchOptions.headers,
  };

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    let data: ApiResponse<T>;
    
    try {
      data = await response.json();
    } catch {
      // If JSON parsing fails, create a generic error response
      data = {
        success: false,
        message: response.ok ? 'Request completed successfully' : 'An error occurred',
      };
    }

    if (!response.ok) {
      // Handle different HTTP status codes with user-friendly messages
      // Try to get error message from either 'message' or 'error' field
      const errorText = typeof data.error === 'string' ? data.error : data.message;
      let errorMessage = errorText || getDefaultErrorMessage(response.status);
      
      if (showErrorToast) {
        const { error: showError } = useEnhancedToast();
        showError(errorMessage);
      }

      throw new ApiError(
        errorMessage,
        response.status,
        typeof data.error === 'object' ? data.error?.code : (data as any).details?.code,
        typeof data.error === 'object' ? data.error?.details : (data as any).details,
        typeof data.error === 'object' ? data.error?.requestId : undefined
      );
    }

    // Show success toast if requested
    if (showSuccessToast && successMessage) {
      const { success } = useEnhancedToast();
      success(successMessage);
    }

    // Return the data directly or the whole response if data is not available
    return data.data !== undefined ? data.data : (data as T);
  } catch (error) {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError = 'Unable to connect to the server. Please check your internet connection.';
      
      if (showErrorToast) {
        const { error: showError } = useEnhancedToast();
        showError(networkError, 'Connection Error');
      }
      
      throw new ApiError(networkError, 0, 'NETWORK_ERROR');
    }

    // Re-throw ApiError instances
    if (error instanceof ApiError) {
      throw error;
    }

    // Handle unexpected errors
    const unexpectedError = 'An unexpected error occurred. Please try again.';
    
    if (showErrorToast) {
      const { error: showError } = useEnhancedToast();
      showError(unexpectedError, 'Unexpected Error');
    }
    
    throw new ApiError(unexpectedError, 500, 'UNEXPECTED_ERROR');
  }
}

// Default error messages for HTTP status codes
function getDefaultErrorMessage(status: number): string {
  const errorMessages: Record<number, string> = {
    400: 'The request was invalid. Please check your input and try again.',
    401: 'Please log in to access this feature.',
    403: 'You don\'t have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'This action conflicts with the current state. Please refresh and try again.',
    422: 'The data provided is invalid. Please check your input.',
    429: 'You\'re sending requests too quickly. Please wait a moment.',
    500: 'We\'re experiencing technical difficulties. Please try again later.',
    502: 'Our servers are temporarily unavailable. Please try again in a few minutes.',
    503: 'Service is temporarily unavailable. We\'re working to restore it.',
    504: 'The request timed out. Please try again.',
  };

  return errorMessages[status] || 'An error occurred. Please try again.';
}

// Utility functions for common API patterns
export const api = {
  get: <T = any>(url: string, options?: Omit<Parameters<typeof apiRequest>[1], 'method'>) =>
    apiRequest<T>(url, { ...options, method: 'GET' }),
    
  post: <T = any>(url: string, data?: any, options?: Omit<Parameters<typeof apiRequest>[1], 'method' | 'body'>) =>
    apiRequest<T>(url, { 
      ...options, 
      method: 'POST', 
      body: data ? JSON.stringify(data) : undefined 
    }),
    
  put: <T = any>(url: string, data?: any, options?: Omit<Parameters<typeof apiRequest>[1], 'method' | 'body'>) =>
    apiRequest<T>(url, { 
      ...options, 
      method: 'PUT', 
      body: data ? JSON.stringify(data) : undefined 
    }),
    
  patch: <T = any>(url: string, data?: any, options?: Omit<Parameters<typeof apiRequest>[1], 'method' | 'body'>) =>
    apiRequest<T>(url, { 
      ...options, 
      method: 'PATCH', 
      body: data ? JSON.stringify(data) : undefined 
    }),
    
  delete: <T = any>(url: string, options?: Omit<Parameters<typeof apiRequest>[1], 'method'>) =>
    apiRequest<T>(url, { ...options, method: 'DELETE' }),
};

// Retry wrapper for failed requests
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on authentication or authorization errors
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        throw error;
      }
      
      // Don't retry on the last attempt
      if (attempt === maxAttempts) {
        break;
      }
      
      // Wait before retrying with exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
    }
  }

  throw lastError!;
}

// Request debouncing for search and other frequent operations
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}