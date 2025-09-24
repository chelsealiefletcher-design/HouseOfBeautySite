import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;

if (!stripePublicKey) {
  console.warn('⚠️ VITE_STRIPE_PUBLIC_KEY is not configured. Stripe payments will not work.');
}

const stripePromise = stripePublicKey ? loadStripe(stripePublicKey) : null;

interface StripeCheckoutProps {
  clientSecret: string;
  onSuccess: () => void;
  onError: (error: string) => void;
}

function CheckoutForm({ onSuccess, onError }: { onSuccess: () => void; onError: (error: string) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/subscription/success`,
        },
      });

      if (error) {
        if (error.type === 'card_error' || error.type === 'validation_error') {
          onError(error.message || 'Payment failed');
        } else {
          onError('An unexpected error occurred');
        }
      } else {
        onSuccess();
      }
    } catch (err) {
      onError('Payment processing failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement 
        options={{
          layout: 'tabs'
        }}
      />
      <Button
        type="submit"
        disabled={!stripe || isLoading}
        className="w-full"
        data-testid="button-complete-payment"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          'Complete Payment'
        )}
      </Button>
    </form>
  );
}

export function StripeCheckout({ clientSecret, onSuccess, onError }: StripeCheckoutProps) {
  // Check if Stripe is properly configured
  if (!stripePromise) {
    return (
      <div className="p-6 text-center space-y-4">
        <div className="text-red-600 font-medium">
          ⚠️ Payment System Unavailable
        </div>
        <p className="text-muted-foreground text-sm">
          Stripe payments are not configured. Please contact support to complete your subscription.
        </p>
        <Button 
          variant="outline" 
          onClick={() => onError('Stripe payment system not configured')}
          data-testid="button-stripe-error"
        >
          Close
        </Button>
      </div>
    );
  }

  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
    },
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <CheckoutForm onSuccess={onSuccess} onError={onError} />
    </Elements>
  );
}