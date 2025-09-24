import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export interface ToastOptions {
  title?: string;
  description: string;
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  action?: React.ReactNode;
}

// Enhanced toast hook with predefined variants
export function useEnhancedToast() {
  const { toast } = useToast();

  const showToast = (options: ToastOptions) => {
    const { variant = 'default', ...rest } = options;
    
    const variantConfig = {
      default: {
        className: 'border-border',
        icon: null,
      },
      success: {
        className: 'border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800',
        icon: <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />,
      },
      error: {
        className: 'border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800',
        icon: <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />,
      },
      warning: {
        className: 'border-yellow-200 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800',
        icon: <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />,
      },
      info: {
        className: 'border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800',
        icon: <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      },
    };

    const config = variantConfig[variant];

    return toast({
      ...rest,
      className: cn(config.className),
      description: config.icon ? (
        <div className="flex items-start gap-3">
          {config.icon}
          <div className="flex-1">
            {rest.title && (
              <div className="font-medium text-sm mb-1">{rest.title}</div>
            )}
            <div className="text-sm">{rest.description}</div>
          </div>
        </div>
      ) : rest.description,
    });
  };

  // Convenience methods
  return {
    toast: showToast,
    success: (description: string, title?: string) => 
      showToast({ variant: 'success', description, title }),
    error: (description: string, title?: string) => 
      showToast({ variant: 'error', description, title }),
    warning: (description: string, title?: string) => 
      showToast({ variant: 'warning', description, title }),
    info: (description: string, title?: string) => 
      showToast({ variant: 'info', description, title }),
  };
}

// Pre-built toast messages for common scenarios
export const ToastMessages = {
  // Success messages
  saved: 'Changes saved successfully',
  created: 'Created successfully',
  updated: 'Updated successfully',
  deleted: 'Deleted successfully',
  published: 'Published successfully',
  unpublished: 'Unpublished successfully',
  
  // Error messages
  saveFailed: 'Failed to save changes. Please try again.',
  createFailed: 'Failed to create. Please try again.',
  updateFailed: 'Failed to update. Please try again.',
  deleteFailed: 'Failed to delete. Please try again.',
  networkError: 'Network error. Please check your connection.',
  unauthorized: 'You are not authorized to perform this action.',
  sessionExpired: 'Your session has expired. Please log in again.',
  
  // Loading messages
  saving: 'Saving changes...',
  creating: 'Creating...',
  updating: 'Updating...',
  deleting: 'Deleting...',
  loading: 'Loading...',
  
  // Booking specific messages
  bookingConfirmed: 'Booking confirmed successfully',
  bookingCancelled: 'Booking cancelled successfully',
  bookingUpdated: 'Booking updated successfully',
  paymentSuccess: 'Payment processed successfully',
  paymentFailed: 'Payment failed. Please try again.',
  
  // Salon specific messages
  salonCreated: 'Salon created successfully',
  salonUpdated: 'Salon information updated',
  websitePublished: 'Website published successfully',
  websiteUnpublished: 'Website unpublished successfully',
  
  // Form validation messages
  invalidEmail: 'Please enter a valid email address',
  requiredField: 'This field is required',
  passwordTooShort: 'Password must be at least 8 characters',
  phoneInvalid: 'Please enter a valid phone number',
} as const;

// Helper function to show success toast for common actions
export function showSuccessToast(message: string, title?: string) {
  const { success } = useEnhancedToast();
  return success(message, title);
}

// Helper function to show error toast for common actions
export function showErrorToast(message: string, title?: string) {
  const { error } = useEnhancedToast();
  return error(message, title);
}

// Progress toast for long running operations
export function useProgressToast() {
  const { toast } = useToast();
  
  return {
    start: (message: string) => {
      return toast({
        title: message,
        description: (
          <div className="flex items-center gap-2">
            <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
            <span>Please wait...</span>
          </div>
        ),
        duration: Infinity, // Don't auto-dismiss
      });
    },
    update: (id: string, progress: number, message?: string) => {
      // This would require extending the toast library to support updates
      // For now, we'll dismiss and show a new one
      return toast({
        title: message || 'Processing...',
        description: (
          <div className="space-y-2">
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-xs text-muted-foreground">
              {Math.round(progress)}% complete
            </div>
          </div>
        ),
        duration: progress >= 100 ? 3000 : Infinity,
      });
    },
  };
}