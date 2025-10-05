import { Request, Response, NextFunction, RequestHandler } from 'express';
import { storage } from '../storage';

/**
 * Role-Based Access Control (RBAC) Middleware
 * 
 * This module provides comprehensive authorization middleware for securing routes
 * based on user roles and salon ownership.
 */

// Extend Express Request to include user information
export interface AuthenticatedRequest extends Request {
  user?: {
    claims?: {
      sub: string; // User ID
    };
  };
  session: any;
}

/**
 * Get the authenticated user from the request
 * Supports multiple authentication methods: session, dev bypass, OIDC
 */
async function getAuthenticatedUser(req: AuthenticatedRequest) {
  // Check session-based authentication (password login)
  if (req.session?.userId) {
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      logSecurityEvent('invalid_session_user', { 
        sessionUserId: req.session.userId,
        route: req.originalUrl || req.path,
        method: req.method,
        ip: req.ip
      });
      return null;
    }
    return user;
  }

  // Check dev bypass mode - ONLY in development environment
  if (req.session?.devUser) {
    const isDevelopment = process.env.NODE_ENV === 'development';
    if (!isDevelopment) {
      logSecurityEvent('dev_bypass_in_production', { 
        sessionDevUser: req.session.devUser,
        route: req.originalUrl || req.path,
        method: req.method,
        ip: req.ip
      });
      return null;
    }
    
    const user = await storage.getUser(req.session.devUser);
    if (!user) {
      logSecurityEvent('invalid_dev_user', { 
        devUserId: req.session.devUser,
        route: req.originalUrl || req.path,
        method: req.method,
        ip: req.ip
      });
      return null;
    }
    return user;
  }

  // Check OIDC authentication
  if (req.user?.claims?.sub) {
    const user = await storage.getUser(req.user.claims.sub);
    if (!user) {
      logSecurityEvent('invalid_oidc_user', { 
        oidcSub: req.user.claims.sub,
        route: req.originalUrl || req.path,
        method: req.method,
        ip: req.ip
      });
      return null;
    }
    return user;
  }

  return null;
}

/**
 * Middleware: Require authentication
 * Verifies user is logged in (any role)
 */
export const requireAuth: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    // Attach user to request for downstream middleware
    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ 
      message: "Authentication failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Super Admin role
 * Only platform administrators can access
 */
export const requireSuperAdmin: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    if (user.role !== 'super_admin') {
      logSecurityEvent('unauthorized_super_admin_access', {
        userId: user.id,
        role: user.role,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Super administrator access required",
        error: "insufficient_permissions"
      });
    }

    // Attach user to request
    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Authorization error:', error);
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Salon Access
 * Verifies user has permission to access the specified salon
 * - Super admins can access any salon
 * - Salon admins and staff can only access their own salon
 */
export const requireSalonAccess: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    // Get requested salon ID from URL parameters
    const requestedSalonId = req.params.salonId;
    
    if (!requestedSalonId) {
      return res.status(400).json({ 
        message: "Salon ID required",
        error: "missing_salon_id"
      });
    }

    // Super admins have access to all salons
    if (user.role === 'super_admin') {
      (req as any).authUser = user;
      return next();
    }

    // Verify user belongs to the requested salon
    if (user.salonId !== requestedSalonId) {
      logSecurityEvent('cross_salon_access_attempt', {
        userId: user.id,
        userSalonId: user.salonId,
        requestedSalonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Access denied to this salon",
        error: "salon_access_denied"
      });
    }

    // User has valid salon access
    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Salon access error:', error);
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Salon Admin role
 * Only salon owners/admins can access (or super admins)
 */
export const requireSalonAdmin: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    const requestedSalonId = req.params.salonId;
    
    if (!requestedSalonId) {
      return res.status(400).json({ 
        message: "Salon ID required",
        error: "missing_salon_id"
      });
    }

    // Super admins bypass salon-specific checks
    if (user.role === 'super_admin') {
      (req as any).authUser = user;
      return next();
    }

    // Verify user belongs to the requested salon
    if (user.salonId !== requestedSalonId) {
      logSecurityEvent('cross_salon_admin_access_attempt', {
        userId: user.id,
        userSalonId: user.salonId,
        requestedSalonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Access denied to this salon",
        error: "salon_access_denied"
      });
    }

    // Must be salon admin
    if (user.role !== 'salon_admin') {
      logSecurityEvent('non_admin_access_attempt', {
        userId: user.id,
        role: user.role,
        salonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Salon administrator access required",
        error: "admin_required"
      });
    }

    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Salon admin access error:', error);
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Staff Access
 * Verifies user is staff at the specified salon
 * - Super admins can access any salon
 * - Salon admins can access their salon
 * - Staff members can access their salon
 */
export const requireStaffAccess: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    const requestedSalonId = req.params.salonId;
    
    if (!requestedSalonId) {
      return res.status(400).json({ 
        message: "Salon ID required",
        error: "missing_salon_id"
      });
    }

    // Super admins bypass checks
    if (user.role === 'super_admin') {
      (req as any).authUser = user;
      return next();
    }

    // EXPLICIT role whitelist - only these roles allowed
    const allowedRoles = ['staff_member', 'salon_admin'];
    if (!allowedRoles.includes(user.role)) {
      logSecurityEvent('unauthorized_staff_access', {
        userId: user.id,
        role: user.role,
        salonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Staff access required",
        error: "staff_required"
      });
    }

    // Verify user belongs to the requested salon
    if (!user.salonId || user.salonId !== requestedSalonId) {
      logSecurityEvent('cross_salon_staff_access', {
        userId: user.id,
        userSalonId: user.salonId,
        requestedSalonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Access denied to this salon",
        error: "salon_access_denied"
      });
    }

    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Staff access error:', error);
    logSecurityEvent('staff_access_error', { 
      error: error instanceof Error ? error.message : 'unknown',
      route: req.originalUrl || req.path,
      method: req.method,
      ip: req.ip
    });
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Own Staff Access
 * Staff members can only access their own data (not other staff members')
 * - Super admins and salon admins bypass this check
 */
export const requireOwnStaffAccess: RequestHandler = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "not_authenticated"
      });
    }

    const requestedStaffId = req.params.staffId;
    
    if (!requestedStaffId) {
      return res.status(400).json({ 
        message: "Staff ID required",
        error: "missing_staff_id"
      });
    }

    // Fetch the requested staff member
    const staffMember = await storage.getStaffMemberById(requestedStaffId);
    if (!staffMember) {
      return res.status(404).json({ 
        message: "Staff member not found",
        error: "staff_not_found"
      });
    }

    // Super admins can access any staff data
    if (user.role === 'super_admin') {
      (req as any).authUser = user;
      return next();
    }

    // Salon admins can access their salon's staff data
    if (user.role === 'salon_admin') {
      // Verify user has a salonId and it matches the staff member's salon
      if (!user.salonId || staffMember.salonId !== user.salonId) {
        logSecurityEvent('cross_salon_staff_access_admin', {
          adminId: user.id,
          adminSalonId: user.salonId,
          staffMemberSalonId: staffMember.salonId,
          staffMemberId: requestedStaffId,
          route: req.path,
          method: req.method,
          ip: req.ip
        });
        return res.status(403).json({ 
          message: "Access denied to this staff member",
          error: "staff_access_denied"
        });
      }
      (req as any).authUser = user;
      return next();
    }

    // Staff members can only access their own data
    if (user.role === 'staff_member') {
      // Verify salon alignment
      if (!user.salonId || staffMember.salonId !== user.salonId) {
        logSecurityEvent('staff_salon_mismatch', {
          staffUserId: user.id,
          userSalonId: user.salonId,
          staffMemberSalonId: staffMember.salonId,
          route: req.path,
          method: req.method,
          ip: req.ip
        });
        return res.status(403).json({ 
          message: "Salon alignment error",
          error: "salon_mismatch"
        });
      }
      
      // Verify ownership
      if (staffMember.userId !== user.id) {
        logSecurityEvent('staff_access_other_staff', {
          staffUserId: user.id,
          requestedStaffId: requestedStaffId,
          route: req.path,
          method: req.method,
          ip: req.ip
        });
        return res.status(403).json({ 
          message: "Can only access your own data",
          error: "own_data_only"
        });
      }
    } else {
      // Any other role is denied
      logSecurityEvent('invalid_role_staff_access', {
        userId: user.id,
        role: user.role,
        requestedStaffId: requestedStaffId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Invalid role for staff access",
        error: "invalid_role"
      });
    }

    (req as any).authUser = user;
    next();
  } catch (error) {
    console.error('Own staff access error:', error);
    logSecurityEvent('own_staff_access_error', { 
      error: error instanceof Error ? error.message : 'unknown',
      route: req.originalUrl || req.path,
      method: req.method,
      ip: req.ip
    });
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Middleware: Require Customer Access
 * Verifies authenticated customer can only access their own data
 */
export const requireCustomerAccess: RequestHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const salonCustomer = (req.session as any).salonCustomer;
    
    if (!salonCustomer) {
      return res.status(401).json({ 
        message: "Customer authentication required",
        error: "not_authenticated"
      });
    }

    const requestedSalonId = req.params.salonId;
    
    // Verify customer belongs to this salon
    if (salonCustomer.salonId !== requestedSalonId) {
      logSecurityEvent('cross_salon_customer_access', {
        customerId: salonCustomer.id,
        customerSalonId: salonCustomer.salonId,
        requestedSalonId: requestedSalonId,
        route: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(403).json({ 
        message: "Access denied to this salon",
        error: "salon_access_denied"
      });
    }

    // Attach customer to request
    (req as any).authCustomer = salonCustomer;
    next();
  } catch (error) {
    console.error('Customer access error:', error);
    return res.status(403).json({ 
      message: "Authorization failed",
      error: "auth_error"
    });
  }
};

/**
 * Audit log helper
 * Logs important security events for compliance and debugging
 * Includes IP, session ID, timestamp, and user context
 */
export function logSecurityEvent(event: string, details: any) {
  const timestamp = new Date().toISOString();
  
  // Structured logging with all security context
  const logEntry = {
    timestamp,
    event,
    ...details,
    environment: process.env.NODE_ENV || 'unknown'
  };
  
  // Console logging for immediate visibility
  console.warn(`[SECURITY AUDIT] ${timestamp} - ${event}:`, JSON.stringify(logEntry));
  
  // TODO: Store in database audit_logs table for compliance and analysis
  // TODO: Implement rate limiting and account lockout based on failed attempts
  // TODO: Alert on critical events (multiple failed auth, privilege escalation attempts)
  // This is tracked in task sec-5
}
