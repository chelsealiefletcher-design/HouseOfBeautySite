// Mock Stripe service for development and testing
// This allows payment functionality to work without real Stripe keys

export interface MockPaymentIntent {
  id: string;
  client_secret: string;
  amount: number;
  currency: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'succeeded' | 'canceled';
}

export interface MockSubscription {
  id: string;
  customer: string;
  status: 'active' | 'inactive' | 'trialing' | 'past_due';
  current_period_end?: number;
  items?: {
    data: Array<{
      price: {
        id: string;
        currency: string;
        recurring: {
          interval: string;
        };
      };
    }>;
  };
  latest_invoice?: {
    payment_intent: {
      client_secret: string;
    };
  };
}

export class MockStripeService {
  private paymentIntents: Map<string, MockPaymentIntent> = new Map();
  private subscriptions: Map<string, MockSubscription> = new Map();
  private customers: Map<string, { id: string; email: string; name?: string }> = new Map();

  async createPaymentIntent(params: { amount: number; currency?: string }): Promise<MockPaymentIntent> {
    const id = `pi_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const clientSecret = `${id}_secret_mock`;
    
    const paymentIntent: MockPaymentIntent = {
      id,
      client_secret: clientSecret,
      amount: params.amount,
      currency: params.currency || 'gbp',
      status: 'requires_payment_method'
    };

    this.paymentIntents.set(id, paymentIntent);
    
    console.log(`[MOCK STRIPE] Created payment intent: ${id} for £${params.amount / 100}`);
    return paymentIntent;
  }

  async createCustomer(params: { email: string; name?: string }): Promise<{ id: string }> {
    const id = `cus_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const customer = { id, email: params.email, name: params.name };
    
    this.customers.set(id, customer);
    
    console.log(`[MOCK STRIPE] Created customer: ${id} (${params.email})`);
    return customer;
  }

  async createSubscription(params: { 
    customer: string; 
    items: Array<{ price: string }>; 
    payment_behavior?: string;
    expand?: string[];
  }): Promise<MockSubscription> {
    const id = `sub_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const clientSecret = `pi_mock_${Date.now()}_secret_mock`;
    
    // Mock current period end (30 days from now for monthly, 365 for annual)
    const now = Math.floor(Date.now() / 1000);
    const isAnnual = params.items[0]?.price?.includes('annual') || params.items[0]?.price?.includes('year');
    const periodEnd = now + (isAnnual ? 365 * 24 * 60 * 60 : 30 * 24 * 60 * 60);
    
    const subscription: MockSubscription = {
      id,
      customer: params.customer,
      status: 'active',
      current_period_end: periodEnd,
      items: {
        data: params.items.map(item => ({
          price: {
            id: item.price,
            currency: 'gbp',
            recurring: {
              interval: isAnnual ? 'year' : 'month'
            }
          }
        }))
      },
      latest_invoice: {
        payment_intent: {
          client_secret: clientSecret
        }
      }
    };

    this.subscriptions.set(id, subscription);
    
    console.log(`[MOCK STRIPE] Created subscription: ${id} for customer: ${params.customer}`);
    return subscription;
  }

  async retrieveSubscription(subscriptionId: string): Promise<MockSubscription | null> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (subscription) {
      console.log(`[MOCK STRIPE] Retrieved subscription: ${subscriptionId}`);
      return subscription;
    }
    
    // If subscription not found in memory, create a mock one for testing
    console.log(`[MOCK STRIPE] Subscription ${subscriptionId} not found, creating mock data`);
    const mockSubscription: MockSubscription = {
      id: subscriptionId,
      customer: 'cus_mock_customer',
      status: 'active',
      current_period_end: Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60), // 30 days from now
      items: {
        data: [{
          price: {
            id: 'price_mock_professional_monthly',
            currency: 'gbp',
            recurring: {
              interval: 'month'
            }
          }
        }]
      }
    };
    
    return mockSubscription;
  }

  // Mock webhook for testing payment completion
  async simulatePaymentSuccess(paymentIntentId: string): Promise<boolean> {
    const paymentIntent = this.paymentIntents.get(paymentIntentId);
    if (paymentIntent) {
      paymentIntent.status = 'succeeded';
      console.log(`[MOCK STRIPE] Payment succeeded for: ${paymentIntentId}`);
      return true;
    }
    return false;
  }
}

export const mockStripe = new MockStripeService();