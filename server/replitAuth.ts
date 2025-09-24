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
if (!process.env.REPLIT_DOMAINS && !isDevelopment()) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

if (isProductionSafe() && !process.env.REPLIT_DOMAINS) {
  throw new Error("Production environment requires REPLIT_DOMAINS configuration");
}

if (isProductionSafe() && !process.env.REPL_ID) {
  throw new Error("Production environment requires REPL_ID configuration");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  // Production-ready session configuration
  const isProduction = isProductionSafe();
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction, // Always secure in production
      sameSite: 'lax', // Required for OIDC callback flows to work in production
      maxAge: sessionTtl,
    },
    name: 'replit.sid', // Custom session name for security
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
  } else if (isProductionSafe()) {
    console.log('🔒 Production authentication mode: OIDC only, development bypass disabled');
  }

  const config = await getOidcConfig();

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

  for (const domain of process.env
    .REPLIT_DOMAINS!.split(",")) {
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
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    try {
      const strategy = `replitauth:${req.hostname}`;
      
      // Verify the strategy exists for this domain
      try {
        // Try to access the strategy - will throw if it doesn't exist
        (passport as any)._strategy(strategy);
      } catch {
        return res.status(400).json({ 
          message: "Authentication not configured for this domain" 
        });
      }
      
      passport.authenticate(strategy, {
        prompt: "login consent",
        scope: ["openid", "email", "profile", "offline_access"],
      })(req, res, next);
    } catch (error) {
      console.error('Login initiation failed:', error);
      res.status(500).json({ message: "Authentication service unavailable" });
    }
  });

  app.get("/api/callback", (req, res, next) => {
    const strategy = `replitauth:${req.hostname}`;
    
    passport.authenticate(strategy, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login?error=auth_failed",
    })(req, res, (err: any) => {
      if (err) {
        console.error('Authentication callback failed:', err);
        return res.redirect('/api/login?error=callback_failed');
      }
      next();
    });
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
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

  // In development mode, check if we have a dev user bypass
  if (shouldAllowDevBypass() && req.user && req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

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
