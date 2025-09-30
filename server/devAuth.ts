// Development authentication bypass
// This allows testing with seeded users without OIDC authentication
// Only works when NODE_ENV=development

import type { Express, RequestHandler } from "express";
import { storage } from "./storage";

export interface DevUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  salonId?: string;
}

// Seeded development users for testing different roles
export const DEV_USERS: DevUser[] = [
  {
    id: "super-admin-001", 
    email: "admin@beautyplatform.com",
    firstName: "Platform",
    lastName: "Administrator",
    role: "super_admin"
  },
  {
    id: "6Zm_AukzI8ip8SQTqGCeV",
    email: "sarah@luxebeautystudio.co.uk", 
    firstName: "Sarah",
    lastName: "Mitchell",
    role: "salon_admin"
  },
  {
    id: "-HbwxCVAR0GX51UUzI4jA",
    email: "james@urbanglow.co.uk",
    firstName: "James", 
    lastName: "Wilson",
    role: "salon_admin"
  },
  {
    id: "pRmjR9JsXQZJdAz9457vc", 
    email: "emma@serenityspa.co.uk",
    firstName: "Emma",
    lastName: "Thompson", 
    role: "salon_admin"
  },
  {
    id: "tIZw2TBzTD5ba4kLoONME",
    email: "jenny.beautician@luxebeautystudio.co.uk",
    firstName: "Jenny",
    lastName: "Roberts", 
    role: "staff_member"
  }
];

export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

export function isProductionSafe(): boolean {
  // Additional safety checks for production
  const nodeEnv = process.env.NODE_ENV;
  const replitDomains = process.env.REPLIT_DOMAINS;
  
  // Production is when NODE_ENV is explicitly 'production' AND we have proper Replit config
  return nodeEnv === 'production' && !!replitDomains;
}

export function shouldAllowDevBypass(): boolean {
  // Only allow development bypass if we're explicitly in development mode
  // AND we don't have production configuration
  return isDevelopment() && !isProductionSafe();
}

export const developmentAuthBypass: RequestHandler = async (req: any, res, next) => {
  // PRODUCTION SAFETY: Strict environment checks
  if (!shouldAllowDevBypass()) {
    return next();
  }

  try {
    // Check if user is already authenticated via dev bypass
    if (req.session?.devUser) {
      if (isDevelopment()) {
        console.log('[DEV AUTH] Found devUser in session:', req.session.devUser.id);
      }
      
      const user = await storage.getUser(req.session.devUser.id);
      if (user) {
        // Mock the OIDC user structure for compatibility
        req.user = {
          claims: {
            sub: user.id,
            email: user.email,
            first_name: user.firstName,
            last_name: user.lastName
          },
          expires_at: Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
        };
        req.isAuthenticated = () => true;
        return next();
      } else {
        // Clear invalid session
        req.session.devUser = null;
        if (isDevelopment()) {
          console.warn('[DEV AUTH] User not found in database, clearing session');
        }
      }
    }

    // Check for dev user selection in headers or query params
    const selectedUserId = req.headers['x-dev-user-id'] || req.query.devUserId;
    if (selectedUserId && typeof selectedUserId === 'string') {
      const devUser = DEV_USERS.find(u => u.id === selectedUserId);
      if (devUser) {
        const user = await storage.getUser(devUser.id);
        if (user) {
          req.session.devUser = devUser;
          req.user = {
            claims: {
              sub: user.id,
              email: user.email,
              first_name: user.firstName,
              last_name: user.lastName
            },
            expires_at: Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
          };
          req.isAuthenticated = () => true;
          
          if (isDevelopment()) {
            console.log('[DEV AUTH] ✅ Set dev user from parameter:', user.email);
          }
          
          return next();
        } else {
          if (isDevelopment()) {
            console.warn('[DEV AUTH] ⚠️ Dev user not found in database:', selectedUserId);
          }
        }
      } else {
        if (isDevelopment()) {
          console.warn('[DEV AUTH] ⚠️ Invalid dev user ID:', selectedUserId);
        }
      }
    }
  } catch (error) {
    console.error('[DEV AUTH] 🔴 Error in development authentication bypass:', error);
    // Clear any problematic session data
    if (req.session) {
      req.session.devUser = null;
    }
  }

  next();
};

export function setupDevelopmentAuth(app: Express) {
  // PRODUCTION SAFETY: Only setup development auth if explicitly allowed
  if (!shouldAllowDevBypass()) {
    return;
  }

  console.log('[DEV AUTH] Development authentication bypass enabled');
  
  // Development auth routes
  app.get('/api/dev/users', (req, res) => {
    res.json({ users: DEV_USERS });
  });

  app.post('/api/dev/login', async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: 'User ID is required' });
      }
      
      const devUser = DEV_USERS.find(u => u.id === userId);
      
      if (!devUser) {
        return res.status(400).json({ 
          message: 'Invalid development user ID',
          availableUsers: DEV_USERS.map(u => ({ id: u.id, email: u.email, role: u.role }))
        });
      }

      const user = await storage.getUser(devUser.id);
      if (!user) {
        return res.status(404).json({ 
          message: 'User not found in database. Please ensure database is seeded.',
          userId: devUser.id
        });
      }

      if (isDevelopment()) {
        console.log('[DEV AUTH] Setting session devUser:', devUser.id);
      }
      
      req.session.devUser = devUser;
      req.session.save((err) => {
        if (err) {
          console.error('[DEV AUTH] Session save error:', err);
          return res.status(500).json({ 
            message: 'Session save failed',
            error: err.message
          });
        }
        
        if (isDevelopment()) {
          console.log('[DEV AUTH] ✅ Session saved successfully, session ID:', req.sessionID);
        }
        
        res.json({ 
          message: 'Development login successful', 
          user: { id: user.id, email: user.email, role: user.role },
          sessionId: req.sessionID
        });
      });
    } catch (error) {
      console.error('[DEV AUTH] 🔴 Development login failed:', error);
      res.status(500).json({ 
        message: 'Development login failed',
        error: isDevelopment() ? (error instanceof Error ? error.message : String(error)) : 'Internal server error'
      });
    }
  });

  // Login with username and password (for testing)
  app.post('/api/dev/login-credentials', async (req, res) => {
    // Hard guard: only allow in development mode
    if (!shouldAllowDevBypass()) {
      return res.status(404).json({ message: 'Not found' });
    }
    
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
      }
      
      // For development, check if the user exists in DEV_USERS
      // In a real scenario, you'd verify the password using bcrypt
      const devUser = DEV_USERS.find((u: typeof DEV_USERS[0]) => u.email.toLowerCase() === username.toLowerCase());
      
      if (!devUser) {
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      
      // Get user from database
      const user = await storage.getUser(devUser.id);
      
      if (!user) {
        return res.status(404).json({ 
          message: 'User not found in database. Please ensure database is seeded.',
          userId: devUser.id
        });
      }
      
      if (isDevelopment()) {
        console.log('[DEV AUTH] Credentials login for:', username);
      }
      
      req.session.devUser = devUser;
      req.session.save((err) => {
        if (err) {
          console.error('[DEV AUTH] Session save error:', err);
          return res.status(500).json({ 
            message: 'Session save failed',
            error: err.message
          });
        }
        
        if (isDevelopment()) {
          console.log('[DEV AUTH] ✅ Credentials login successful, session ID:', req.sessionID);
        }
        
        res.json({ 
          message: 'Login successful', 
          user: { id: user.id, email: user.email, role: user.role },
          sessionId: req.sessionID
        });
      });
    } catch (error) {
      console.error('[DEV AUTH] 🔴 Credentials login failed:', error);
      res.status(500).json({ 
        message: 'Login failed',
        error: isDevelopment() ? (error instanceof Error ? error.message : String(error)) : 'Internal server error'
      });
    }
  });

  app.post('/api/dev/logout', (req, res) => {
    try {
      if (req.session) {
        req.session.devUser = null;
        req.session.save((err) => {
          if (err) {
            console.error('[DEV AUTH] Session save error during logout:', err);
            return res.status(500).json({ message: 'Logout failed' });
          }
          
          if (isDevelopment()) {
            console.log('[DEV AUTH] ✅ Development logout successful');
          }
          
          res.json({ message: 'Development logout successful' });
        });
      } else {
        res.json({ message: 'No active session to logout' });
      }
    } catch (error) {
      console.error('[DEV AUTH] 🔴 Development logout failed:', error);
      res.status(500).json({ 
        message: 'Development logout failed',
        error: isDevelopment() ? (error instanceof Error ? error.message : String(error)) : 'Internal server error'
      });
    }
  });
}