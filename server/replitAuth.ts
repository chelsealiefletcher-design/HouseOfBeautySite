import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { users } from "@shared/schema";
import { developmentAuthBypass, setupDevelopmentAuth, isDevelopment, shouldAllowDevBypass, isProductionSafe } from "./devAuth";

// PRODUCTION SAFETY: Ensure proper environment configuration
function validateEnvironmentConfig() {
  const errors: string[] = [];
  
  if (!process.env.REPLIT_DOMAINS && !isDevelopment()) {
    errors.push("Environment variable REPLIT_DOMAINS not provided");
  }
  
  if (isProductionSafe()) {
    if (!process.env.REPLIT_DOMAINS) {
      errors.push("Production environment requires REPLIT_DOMAINS configuration");
    }
    if (!process.env.REPL_ID) {
      errors.push("Production environment requires REPL_ID configuration");
    }
  }
  
  // Validate REPL_ID exists when OIDC is needed
  if (!shouldAllowDevBypass() && !process.env.REPL_ID) {
    errors.push("REPL_ID is required for OIDC authentication");
  }
  
  if (errors.length > 0) {
    console.error('❌ Authentication configuration errors:', errors);
    if (isProductionSafe()) {
      throw new Error(`Authentication configuration invalid: ${errors.join(', ')}`);
    }
  }
}

// Validate environment on module load
validateEnvironmentConfig();

const getOidcConfig = memoize(
  async () => {
    try {
      const issuerUrl = process.env.ISSUER_URL || "https://replit.com/oidc";
      const replId = process.env.REPL_ID;
      
      if (!replId) {
        throw new Error('REPL_ID environment variable is required for OIDC authentication');
      }
      
      if (isDevelopment()) {
        console.log('[OIDC CONFIG] Discovering OIDC configuration...');
        console.log('[OIDC CONFIG] Issuer URL:', issuerUrl);
        console.log('[OIDC CONFIG] Client ID:', replId);
      }
      
      const config = await client.discovery(
        new URL(issuerUrl),
        replId
      );
      
      if (isDevelopment()) {
        console.log('[OIDC CONFIG] ✅ OIDC discovery successful');
      }
      
      return config;
    } catch (error) {
      console.error('[OIDC CONFIG] ❌ OIDC discovery failed:', error);
      throw new Error(`OIDC configuration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is required for sessions');
  }
  
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET environment variable is required');
  }
  
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true, // Allow session table creation in development
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  // Production-ready session configuration
  const isProduction = isProductionSafe();
  
  if (isDevelopment()) {
    console.log('[SESSION CONFIG] Setting up sessions with PostgreSQL store');
  }
  
  return session({
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction, // Always secure in production
      sameSite: isProduction ? 'none' : 'lax', // Use 'none' for cross-site OIDC in production
      maxAge: sessionTtl,
      domain: isProduction ? undefined : undefined, // Let browser set appropriate domain
    },
    name: 'replit.sid', // Custom session name for security
    rolling: true, // Extend session on activity
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  try {
    // Check if user already exists to determine if this is a new user
    const existingUser = await storage.getUser(claims["sub"]);
    
    // Use the InsertUser type which includes id for auth upserts
    const userData: typeof users.$inferInsert = {
      id: claims["sub"],
      email: claims["email"],
      firstName: claims["first_name"],
      lastName: claims["last_name"],
      profileImageUrl: claims["profile_image_url"],
      // Set default role for new users - customer for general public access
      // Salon owners will need to be upgraded to salon_admin separately
      role: existingUser?.role || "customer",
    };
    
    const user = await storage.upsertUser(userData as any); // Cast since this is a special auth case
    
    if (!existingUser && isDevelopment()) {
      console.log('[OIDC AUTH] New user registered:', user.email, 'with role:', user.role);
    }
    
    return user;
  } catch (error) {
    console.error('Error upserting user:', error);
    throw new Error('Failed to create or update user account');
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Setup development authentication bypass only if explicitly allowed
  if (shouldAllowDevBypass()) {
    app.use(developmentAuthBypass);
    setupDevelopmentAuth(app);
    console.log('🔄 Development authentication bypass enabled');
  } else if (isProductionSafe()) {
    console.log('🔒 Production authentication mode: OIDC only, development bypass disabled');
  }

  // Get OIDC configuration with error handling
  let config;
  try {
    config = await getOidcConfig();
  } catch (error) {
    console.error('🔴 Failed to initialize OIDC configuration:', error);
    if (shouldAllowDevBypass()) {
      console.log('⚠️  Continuing with development bypass only due to OIDC configuration failure');
      return;
    } else {
      throw new Error('OIDC authentication is required but configuration failed');
    }
  }

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    try {
      const user = {};
      updateUserSession(user, tokens);
      
      // Create or update user with proper role assignment
      await upsertUser(tokens.claims());
      
      verified(null, user);
    } catch (error) {
      console.error('Authentication verification failed:', error);
      verified(error, false);
    }
  };

  // Setup OIDC strategies for each domain
  const domains = process.env.REPLIT_DOMAINS?.split(",") || [];
  
  if (domains.length === 0) {
    console.warn('⚠️  No REPLIT_DOMAINS configured, OIDC authentication will not work');
    if (!shouldAllowDevBypass()) {
      throw new Error('REPLIT_DOMAINS must be configured for production authentication');
    }
  }
  
  for (const domain of domains) {
    try {
      const strategy = new Strategy(
        {
          name: `replitauth:${domain}`,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      
      if (isDevelopment()) {
        console.log(`[AUTH SETUP] ✅ Configured OIDC strategy for domain: ${domain}`);
      }
    } catch (error) {
      console.error(`🔴 Failed to setup OIDC strategy for domain ${domain}:`, error);
      throw error;
    }
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    try {
      const strategy = `replitauth:${req.hostname}`;
      
      // Store redirect URL in session for post-login redirect
      const redirectUrl = (req.query.redirect as string) || '/post-login';
      (req.session as any).redirectAfterLogin = redirectUrl;
      
      // Check if development bypass should handle this
      if (shouldAllowDevBypass()) {
        console.log('[AUTH] Development mode - redirecting to admin login');
        return res.redirect(`/admin/login?redirect=${encodeURIComponent(redirectUrl)}`);
      }
      
      // Verify the strategy exists for this domain
      try {
        const strategyInstance = (passport as any)._strategy(strategy);
        if (!strategyInstance) {
          throw new Error('Strategy not found');
        }
      } catch (strategyError) {
        console.error(`🔴 Authentication strategy not found for domain: ${req.hostname}`);
        return res.status(400).json({ 
          message: `Authentication not configured for domain: ${req.hostname}`,
          domain: req.hostname,
          availableDomains: process.env.REPLIT_DOMAINS?.split(',') || []
        });
      }
      
      if (isDevelopment()) {
        console.log(`[AUTH] Initiating OIDC login for domain: ${req.hostname}`);
      }
      
      passport.authenticate(strategy, {
        prompt: "login consent",
        scope: ["openid", "email", "profile", "offline_access"],
      })(req, res, next);
    } catch (error) {
      console.error('🔴 Login initiation failed:', error);
      res.status(500).json({ 
        message: "Authentication service unavailable",
        error: isDevelopment() ? (error instanceof Error ? error.message : String(error)) : undefined
      });
    }
  });

  app.get("/api/callback", (req, res, next) => {
    const strategy = `replitauth:${req.hostname}`;
    
    if (isDevelopment()) {
      console.log(`[AUTH CALLBACK] Processing callback for domain: ${req.hostname}`);
      console.log(`[AUTH CALLBACK] Query params:`, req.query);
    }
    
    // Check for explicit error parameters in callback
    if (req.query.error) {
      console.error('🔴 OIDC callback received error:', req.query.error, req.query.error_description);
      return res.redirect(`/api/login?error=oidc_error&details=${encodeURIComponent(req.query.error as string)}`);
    }
    
    passport.authenticate(strategy, {
      successRedirect: (req.session as any).redirectAfterLogin || '/post-login',
      failureRedirect: "/api/login?error=auth_failed",
    })(req, res, (err: any) => {
      if (err) {
        console.error('🔴 Authentication callback failed:', err);
        
        // Provide more specific error information
        let errorType = 'callback_failed';
        if (err.message?.includes('invalid response')) {
          errorType = 'invalid_response';
        } else if (err.message?.includes('state')) {
          errorType = 'state_mismatch';
        } else if (err.message?.includes('nonce')) {
          errorType = 'nonce_mismatch';
        }
        
        const errorDetails = isDevelopment() ? encodeURIComponent(err.message) : '';
        return res.redirect(`/api/login?error=${errorType}&details=${errorDetails}`);
      }
      
      if (isDevelopment()) {
        console.log('[AUTH CALLBACK] ✅ Authentication successful');
      }
      
      // Manual redirect with cleanup
      const redirectUrl = (req.session as any).redirectAfterLogin || '/post-login';
      delete (req.session as any).redirectAfterLogin; // Clean up session
      res.redirect(redirectUrl);
    });
  });

  app.get("/api/logout", (req, res) => {
    // Clear dev session if present
    if (req.session.devUser) {
      req.session.devUser = null;
    }
    
    req.logout(() => {
      if (shouldAllowDevBypass()) {
        // In development, just redirect to home
        return res.redirect('/');
      }
      
      // In production, use OIDC logout
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;
  const session = req.session as any;

  // Check for local session authentication (password-based login)
  if (session?.userId) {
    // Set req.user.claims.sub for compatibility with existing route handlers
    if (!req.user) {
      (req as any).user = { claims: { sub: session.userId } };
    } else if (!req.user.claims) {
      (req.user as any).claims = { sub: session.userId };
    } else if (!req.user.claims.sub) {
      req.user.claims.sub = session.userId;
    }
    return next();
  }

  // Check for dev user bypass
  if (session?.devUser) {
    if (!req.user) {
      (req as any).user = { claims: { sub: session.devUser } };
    } else if (!req.user.claims) {
      (req.user as any).claims = { sub: session.devUser };
    } else if (!req.user.claims.sub) {
      req.user.claims.sub = session.devUser;
    }
    return next();
  }

  // In development mode, check if we have a dev user bypass
  if (shouldAllowDevBypass() && req.user && req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  // Check for OIDC authentication
  if (!req.isAuthenticated() || !user?.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    console.error('Token refresh failed:', error);
    res.status(401).json({ message: "Session expired. Please log in again." });
    return;
  }
};
