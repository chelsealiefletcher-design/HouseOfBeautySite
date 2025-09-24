import { AlertTriangle, Trash2, Ban, CheckCircle, XCircle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'destructive' | 'warning' | 'info';
  isLoading?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Continue',
  cancelText = 'Cancel',
  variant = 'warning',
  isLoading = false,
}: ConfirmationDialogProps) {
  const getIcon = () => {
    switch (variant) {
      case 'destructive':
        return <Trash2 className="w-6 h-6 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />;
      case 'info':
        return <CheckCircle className="w-6 h-6 text-blue-600" />;
      default:
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />;
    }
  };

  const getConfirmButtonVariant = () => {
    switch (variant) {
      case 'destructive':
        return 'destructive';
      case 'warning':
        return 'destructive';
      case 'info':
        return 'default';
      default:
        return 'destructive';
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent data-testid="confirmation-dialog">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            {getIcon()}
            <AlertDialogTitle>{title}</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-base">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel 
            disabled={isLoading}
            data-testid="button-cancel-confirmation"
          >
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              getConfirmButtonVariant() === 'destructive' && 
              'bg-red-600 hover:bg-red-700 focus:ring-red-600'
            )}
            data-testid="button-confirm-action"
          >
            {isLoading ? 'Processing...' : confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Specialized confirmation dialogs for common actions
interface DeleteConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName: string;
  itemType?: string;
  isLoading?: boolean;
}

export function DeleteConfirmation({
  isOpen,
  onClose,
  onConfirm,
  itemName,
  itemType = 'item',
  isLoading = false,
}: DeleteConfirmationProps) {
  return (
    <ConfirmationDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={`Delete ${itemType}`}
      description={`Are you sure you want to delete "${itemName}"? This action cannot be undone.`}
      confirmText="Delete"
      variant="destructive"
      isLoading={isLoading}
    />
  );
}

interface CancelBookingConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  bookingDetails?: string;
  isLoading?: boolean;
}

export function CancelBookingConfirmation({
  isOpen,
  onClose,
  onConfirm,
  bookingDetails,
  isLoading = false,
}: CancelBookingConfirmationProps) {
  return (
    <ConfirmationDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Cancel Booking"
      description={
        bookingDetails
          ? `Are you sure you want to cancel the booking for ${bookingDetails}?`
          : 'Are you sure you want to cancel this booking?'
      }
      confirmText="Cancel Booking"
      variant="warning"
      isLoading={isLoading}
    />
  );
}

interface PublishConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPublishing?: boolean;
  isUnpublishing?: boolean;
}

export function PublishConfirmation({
  isOpen,
  onClose,
  onConfirm,
  isPublishing = false,
  isUnpublishing = false,
}: PublishConfirmationProps) {
  const action = isUnpublishing ? 'unpublish' : 'publish';
  const actionCaps = isUnpublishing ? 'Unpublish' : 'Publish';
  
  return (
    <ConfirmationDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={`${actionCaps} Website`}
      description={
        isUnpublishing
          ? 'Are you sure you want to unpublish this website? It will no longer be accessible to the public.'
          : 'Are you sure you want to publish this website? It will become publicly accessible.'
      }
      confirmText={actionCaps}
      variant={isUnpublishing ? 'warning' : 'info'}
      isLoading={isPublishing || isUnpublishing}
    />
  );
}