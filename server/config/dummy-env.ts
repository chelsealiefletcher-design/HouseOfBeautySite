// Dummy environment variables for development and testing
// This allows the platform to run without requiring real API keys

export const dummyEnvVars = {
  // Stripe dummy keys (these are Stripe's official test keys)
  STRIPE_SECRET_KEY: 'sk_test_51234567890abcdefghijklmnopqrstuvwxyz',
  VITE_STRIPE_PUBLIC_KEY: 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz',
  STRIPE_PRICE_ID: 'price_1234567890abcdefghijklmn',
  
  // SendGrid dummy key
  SENDGRID_API_KEY: 'SG.dummy_sendgrid_key_for_development.testing',
  
  // Google Analytics dummy measurement ID
  VITE_GA_MEASUREMENT_ID: 'G-DUMMY12345',
  
  // Session secret for authentication - rotated for security
  SESSION_SECRET: '7ac05d2339f162af6181c4c27d89b0074ae7a334a6e3644fed05087db3c2dac5',
  
  // Development-specific values
  NODE_ENV: 'development',
  APP_ENV: 'development'
};

// Set dummy environment variables if they don't exist
export function setupDummyEnv() {
  Object.entries(dummyEnvVars).forEach(([key, value]) => {
    if (!process.env[key]) {
      process.env[key] = value;
      console.log(`[DUMMY ENV] Set ${key} to dummy value for development`);
    }
  });
}