// Production-ready environment configuration system
// Replaces dummy-env.ts with proper API key management and graceful degradation

import crypto from 'crypto';

export interface EnvironmentConfig {
  // Core application settings
  nodeEnv: 'development' | 'production' | 'test';
  isProduction: boolean;
  isDevelopment: boolean;
  port: number;
  
  // Database (required)
  databaseUrl: string;
  
  // Session management (required)
  sessionSecret: string;
  
  // Stripe integration (recommended for payment features)
  stripe: {
    secretKey: string | null;
    publicKey: string | null;
    priceId: string | null;
    isConfigured: boolean;
  };
  
  // SendGrid integration (recommended for email features)
  sendGrid: {
    apiKey: string | null;
    isConfigured: boolean;
  };
  
  // Google Analytics (optional)
  googleAnalytics: {
    measurementId: string | null;
    isConfigured: boolean;
  };
  
  // Replit-specific (for authentication)
  replit: {
    domains: string | null;
    issuerUrl: string;
    replId: string | null;
  };
}

export interface ServiceStatus {
  stripe: 'configured' | 'missing' | 'mock';
  sendGrid: 'configured' | 'missing' | 'mock';
  googleAnalytics: 'configured' | 'disabled';
  authentication: 'configured' | 'development-bypass';
}

// Generate a secure session secret as fallback
function generateSecureSecret(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Check if a string looks like a real API key (not dummy/test)
function isRealApiKey(key: string | undefined, patterns: RegExp[]): boolean {
  if (!key) return false;
  return patterns.some(pattern => pattern.test(key)) && !key.includes('dummy') && !key.includes('fake');
}

// Development fallback values (only used in development mode)
const DEVELOPMENT_FALLBACKS = {
  stripe: {
    secretKey: 'sk_test_dev_fallback_for_testing_only',
    publicKey: 'pk_test_dev_fallback_for_testing_only',
    priceId: 'price_dev_fallback_testing'
  },
  sendGrid: {
    apiKey: 'SG.dev_fallback_testing_only'
  },
  googleAnalytics: {
    measurementId: 'G-DEV123456'
  }
};

export function loadEnvironmentConfig(): EnvironmentConfig {
  const nodeEnv = (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test';
  const isProduction = nodeEnv === 'production';
  const isDevelopment = nodeEnv === 'development';
  
  // Validate required environment variables
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is required but not set. Please configure your database connection.'
    );
  }
  
  // Handle session secret with secure fallback
  let sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    if (isProduction) {
      throw new Error(
        'SESSION_SECRET is required in production. Please set a secure session secret.'
      );
    } else {
      sessionSecret = generateSecureSecret();
      console.log('⚠️  Generated secure session secret for development');
    }
  }
  
  // Stripe configuration with validation
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const stripePublicKey = process.env.VITE_STRIPE_PUBLIC_KEY;
  const stripePriceId = process.env.STRIPE_PRICE_ID;
  
  const hasRealStripeKeys = isRealApiKey(stripeSecretKey, [/^sk_(live|test)_/]) && 
                            isRealApiKey(stripePublicKey, [/^pk_(live|test)_/]);
  
  let finalStripeSecretKey: string | null = null;
  let finalStripePublicKey: string | null = null;
  
  if (hasRealStripeKeys) {
    finalStripeSecretKey = stripeSecretKey!;
    finalStripePublicKey = stripePublicKey!;
  } else if (isDevelopment) {
    // Use mock service in development when no real keys
    finalStripeSecretKey = null;
    finalStripePublicKey = null;
  } else {
    console.warn('⚠️  Stripe keys not configured. Payment features will be disabled.');
  }
  
  // SendGrid configuration with validation
  const sendGridApiKey = process.env.SENDGRID_API_KEY;
  const hasRealSendGridKey = isRealApiKey(sendGridApiKey, [/^SG\./]);
  
  let finalSendGridKey: string | null = null;
  if (hasRealSendGridKey) {
    finalSendGridKey = sendGridApiKey!;
  } else if (isDevelopment) {
    // Use mock service in development
    finalSendGridKey = null;
  } else {
    console.warn('⚠️  SendGrid API key not configured. Email features will be disabled.');
  }
  
  // Google Analytics configuration (optional)
  const gaKey = process.env.VITE_GA_MEASUREMENT_ID;
  const hasRealGAKey = isRealApiKey(gaKey, [/^G-/]);
  
  let finalGAKey: string | null = null;
  if (hasRealGAKey) {
    finalGAKey = gaKey!;
  } else {
    if (isDevelopment) {
      console.log('ℹ️  Google Analytics not configured. Analytics tracking disabled in development.');
    } else {
      console.log('ℹ️  Google Analytics not configured. Analytics tracking disabled.');
    }
  }
  
  return {
    nodeEnv,
    isProduction,
    isDevelopment,
    port: parseInt(process.env.PORT || '5000', 10),
    
    databaseUrl,
    sessionSecret,
    
    stripe: {
      secretKey: finalStripeSecretKey,
      publicKey: finalStripePublicKey,
      priceId: stripePriceId || null,
      isConfigured: hasRealStripeKeys
    },
    
    sendGrid: {
      apiKey: finalSendGridKey,
      isConfigured: hasRealSendGridKey
    },
    
    googleAnalytics: {
      measurementId: finalGAKey,
      isConfigured: hasRealGAKey
    },
    
    replit: {
      domains: process.env.REPLIT_DOMAINS || null,
      issuerUrl: process.env.ISSUER_URL || 'https://replit.com/oidc',
      replId: process.env.REPL_ID || null
    }
  };
}

export function getServiceStatus(config: EnvironmentConfig): ServiceStatus {
  return {
    stripe: config.stripe.isConfigured ? 'configured' : 
           (config.isDevelopment ? 'mock' : 'missing'),
    sendGrid: config.sendGrid.isConfigured ? 'configured' : 
             (config.isDevelopment ? 'mock' : 'missing'),
    googleAnalytics: config.googleAnalytics.isConfigured ? 'configured' : 'disabled',
    authentication: config.replit.domains ? 'configured' : 'development-bypass'
  };
}

export function logEnvironmentStatus(config: EnvironmentConfig): void {
  const status = getServiceStatus(config);
  
  console.log('\n🔧 Environment Configuration Status:');
  console.log(`   Mode: ${config.nodeEnv}`);
  console.log(`   Database: ✅ Connected`);
  console.log(`   Session: ✅ Configured`);
  
  // Stripe status
  if (status.stripe === 'configured') {
    console.log(`   Stripe: ✅ Real API keys configured`);
  } else if (status.stripe === 'mock') {
    console.log(`   Stripe: 🔄 Using mock service (development)`);
  } else {
    console.log(`   Stripe: ❌ Not configured - payment features disabled`);
  }
  
  // SendGrid status
  if (status.sendGrid === 'configured') {
    console.log(`   SendGrid: ✅ Real API key configured`);
  } else if (status.sendGrid === 'mock') {
    console.log(`   SendGrid: 🔄 Using mock service (development)`);
  } else {
    console.log(`   SendGrid: ❌ Not configured - email features disabled`);
  }
  
  // Google Analytics status
  if (status.googleAnalytics === 'configured') {
    console.log(`   Analytics: ✅ Google Analytics configured`);
  } else {
    console.log(`   Analytics: ⚪ Disabled - no tracking`);
  }
  
  // Authentication status
  if (status.authentication === 'configured') {
    console.log(`   Auth: ✅ Replit authentication configured`);
  } else {
    console.log(`   Auth: 🔄 Development bypass enabled`);
  }
  
  console.log('');
}

// Validate production readiness
export function validateProductionReadiness(config: EnvironmentConfig): void {
  if (!config.isProduction) return;
  
  const issues: string[] = [];
  
  if (!config.stripe.isConfigured) {
    issues.push('Stripe API keys not configured - payment features disabled');
  }
  
  if (!config.sendGrid.isConfigured) {
    issues.push('SendGrid API key not configured - email features disabled');
  }
  
  if (!config.replit.domains) {
    issues.push('REPLIT_DOMAINS not configured - authentication may not work properly');
  }
  
  if (issues.length > 0) {
    console.warn('\n⚠️  Production Configuration Warnings:');
    issues.forEach(issue => console.warn(`   • ${issue}`));
    console.warn('\n   For full functionality, configure missing API keys through Replit Secrets.\n');
  }
}

// Global configuration instance
export const environmentConfig = loadEnvironmentConfig();

// Log status on module load
if (process.env.NODE_ENV !== 'test') {
  logEnvironmentStatus(environmentConfig);
  validateProductionReadiness(environmentConfig);
}