// Production-ready Stripe service integration
// Uses real Stripe when configured, mock service in development, or graceful degradation

import { environmentConfig } from '../config/environment';
import { mockStripe, type MockPaymentIntent, type MockSubscription } from './mock-stripe';

// Real Stripe integration when API keys are configured
class RealStripeService {
  private stripe: any;

  constructor(apiKey: string) {
    // Dynamically import Stripe only when needed
    const Stripe = require('stripe');
    this.stripe = new Stripe(apiKey);
  }

  async createPaymentIntent(params: { amount: number; currency?: string }): Promise<MockPaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: params.amount,
        currency: params.currency || 'gbp',
        automatic_payment_methods: {
          enabled: true,
        },
      });

      console.log(`[STRIPE] Created real payment intent: ${paymentIntent.id} for £${params.amount / 100}`);
      
      return {
        id: paymentIntent.id,
        client_secret: paymentIntent.client_secret,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status
      };
    } catch (error) {
      console.error('[STRIPE] Error creating payment intent:', error);
      throw error;
    }
  }

  async createCustomer(params: { email: string; name?: string }): Promise<{ id: string }> {
    try {
      const customer = await this.stripe.customers.create({
        email: params.email,
        name: params.name,
      });

      console.log(`[STRIPE] Created real customer: ${customer.id} (${params.email})`);
      return { id: customer.id };
    } catch (error) {
      console.error('[STRIPE] Error creating customer:', error);
      throw error;
    }
  }

  async createSubscription(params: { 
    customer: string; 
    items: Array<{ price: string }>; 
    payment_behavior?: string;
    expand?: string[];
  }): Promise<MockSubscription> {
    try {
      const subscription = await this.stripe.subscriptions.create({
        customer: params.customer,
        items: params.items,
        payment_behavior: params.payment_behavior || 'default_incomplete',
        expand: params.expand || ['latest_invoice.payment_intent'],
      });

      console.log(`[STRIPE] Created real subscription: ${subscription.id} for customer: ${params.customer}`);
      
      return {
        id: subscription.id,
        customer: subscription.customer,
        status: subscription.status,
        latest_invoice: subscription.latest_invoice ? {
          payment_intent: {
            client_secret: subscription.latest_invoice.payment_intent?.client_secret || ''
          }
        } : undefined
      };
    } catch (error) {
      console.error('[STRIPE] Error creating subscription:', error);
      throw error;
    }
  }

  async retrieveSubscription(subscriptionId: string): Promise<MockSubscription | null> {
    try {
      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId, {
        expand: ['items.data.price']
      });
      console.log(`[STRIPE] Retrieved real subscription: ${subscriptionId}`);
      
      return {
        id: subscription.id,
        customer: subscription.customer,
        status: subscription.status,
        current_period_end: subscription.current_period_end,
        items: {
          data: subscription.items.data.map((item: any) => ({
            price: {
              id: item.price.id,
              currency: item.price.currency,
              recurring: {
                interval: item.price.recurring?.interval
              }
            }
          }))
        }
      };
    } catch (error) {
      console.error('[STRIPE] Error retrieving subscription:', error);
      return null;
    }
  }

  async simulatePaymentSuccess(paymentIntentId: string): Promise<boolean> {
    // This is a development-only method, not applicable for real Stripe
    console.warn('[STRIPE] simulatePaymentSuccess called on real Stripe service - ignoring');
    return false;
  }
}

// Service unavailable handler for production when Stripe is not configured
class UnavailableStripeService {
  private throwUnavailableError(): never {
    throw new Error('Stripe payment service is not configured. Please contact your administrator to set up payment processing.');
  }

  async createPaymentIntent(): Promise<never> {
    this.throwUnavailableError();
  }

  async createCustomer(): Promise<never> {
    this.throwUnavailableError();
  }

  async createSubscription(): Promise<never> {
    this.throwUnavailableError();
  }

  async retrieveSubscription(): Promise<never> {
    this.throwUnavailableError();
  }

  async simulatePaymentSuccess(): Promise<never> {
    this.throwUnavailableError();
  }
}

// Factory function to create the appropriate Stripe service
function createStripeService() {
  const config = environmentConfig;
  
  if (config.stripe.isConfigured && config.stripe.secretKey) {
    // Use real Stripe service
    return new RealStripeService(config.stripe.secretKey);
  } else if (config.isDevelopment) {
    // Use mock service in development
    console.log('🔄 Using mock Stripe service for development');
    return mockStripe;
  } else {
    // Service unavailable in production
    console.warn('❌ Stripe service unavailable - payment features disabled');
    return new UnavailableStripeService();
  }
}

// Export the configured Stripe service
export const stripeService = createStripeService();

// Type exports for compatibility
export type { MockPaymentIntent as PaymentIntent, MockSubscription as Subscription } from './mock-stripe';