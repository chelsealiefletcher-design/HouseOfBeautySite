import type { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import type { Salon } from "@shared/schema";

// Simple in-memory cache for slug→salonId mappings
// In production, consider using Redis or similar
class SlugCache {
  private cache = new Map<string, { salonId: string; salon: Salon; expiry: number }>();
  private readonly TTL = 5 * 60 * 1000; // 5 minutes

  get(slug: string): { salonId: string; salon: Salon } | null {
    const entry = this.cache.get(slug);
    if (!entry) return null;
    
    if (Date.now() > entry.expiry) {
      this.cache.delete(slug);
      return null;
    }
    
    return { salonId: entry.salonId, salon: entry.salon };
  }

  set(slug: string, salonId: string, salon: Salon): void {
    this.cache.set(slug, {
      salonId,
      salon,
      expiry: Date.now() + this.TTL
    });
  }

  invalidate(slug: string): void {
    this.cache.delete(slug);
  }

  clear(): void {
    this.cache.clear();
  }
}

const slugCache = new SlugCache();

// Extended Request interface to include salonId and salon data
export interface SiteRequest extends Request {
  salonId?: string;
  salon?: Salon;
}

/**
 * Middleware to resolve salon slug to salonId and inject into request context
 * Used for /site/:slug routes to enable multi-tenant functionality
 */
export const siteResolver = async (req: SiteRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const slug = req.params.slug;
    
    if (!slug) {
      res.status(400).json({ 
        message: "Salon slug is required" 
      });
      return;
    }

    // Check cache first for performance
    const cached = slugCache.get(slug);
    if (cached) {
      req.salonId = cached.salonId;
      req.salon = cached.salon;
      return next();
    }

    // Query database for salon by slug
    const salon = await storage.getSalonBySlug(slug);
    
    if (!salon) {
      res.status(404).json({ 
        message: "Salon not found",
        slug 
      });
      return;
    }

    // Check if salon is active
    if (salon.status !== 'active') {
      res.status(503).json({ 
        message: "Salon is currently unavailable",
        slug 
      });
      return;
    }

    // Cache the result for future requests
    slugCache.set(slug, salon.id, salon);

    // Inject salon data into request context
    req.salonId = salon.id;
    req.salon = salon;

    next();
  } catch (error) {
    console.error('Site resolver error:', error);
    res.status(500).json({ 
      message: "Internal server error resolving salon" 
    });
    return;
  }
};

/**
 * Utility function to invalidate cached salon data
 * Call this when salon data is updated
 */
export const invalidateSalonCache = (slug: string): void => {
  slugCache.invalidate(slug);
};

/**
 * Utility function to clear all cached salon data
 * Useful for development or when doing bulk updates
 */
export const clearSalonCache = (): void => {
  slugCache.clear();
};

/**
 * Reserved paths that should not be allowed as salon slugs
 * These protect admin and system routes from conflicts
 */
export const RESERVED_PATHS = [
  'api',
  'admin', 
  'app',
  'dashboard',
  'auth',
  'login',
  'logout',
  'signup',
  'register',
  'www',
  'mail',
  'ftp',
  'static',
  'assets',
  'public',
  'private',
  'system',
  'config',
  'health',
  'status',
  'metrics',
  'webhooks',
  'callback',
  'oauth',
  'cdn',
  'media',
  'uploads',
  'downloads',
  'help',
  'support',
  'docs',
  'documentation',
  'terms',
  'privacy',
  'legal'
];

/**
 * Middleware to prevent path conflicts with reserved system routes
 * This should be used when creating or updating salon slugs
 */
export const validateSlugNotReserved = (slug: string): boolean => {
  return !RESERVED_PATHS.includes(slug.toLowerCase());
};