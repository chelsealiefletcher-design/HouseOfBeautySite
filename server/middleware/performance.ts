import type { Request, Response, NextFunction } from "express";
import compression from "compression";
import etag from "etag";

// Performance timing interface
interface PerformanceTiming {
  start: number;
  dbQueries: number;
  cacheHits: number;
  cacheMisses: number;
}

// Extend Request to include performance tracking
declare global {
  namespace Express {
    interface Request {
      performance?: PerformanceTiming;
      startTime?: number;
    }
  }
}

// Compression middleware with optimized settings
export const compressionMiddleware = compression({
  // Only compress responses that are larger than 1KB
  threshold: 1024,
  
  // Compression level (1-9, higher = more compression but slower)
  level: 6,
  
  // Only compress these MIME types
  filter: (req: Request, res: Response) => {
    const contentType = res.get('Content-Type');
    if (!contentType) return false;
    
    // Always compress JSON API responses
    if (contentType.includes('application/json')) return true;
    
    // Compress text content
    if (contentType.includes('text/')) return true;
    
    // Compress JavaScript and CSS
    if (contentType.includes('application/javascript')) return true;
    if (contentType.includes('text/css')) return true;
    
    // Don't compress already compressed files
    if (contentType.includes('image/')) return false;
    if (contentType.includes('video/')) return false;
    if (contentType.includes('audio/')) return false;
    
    return compression.filter(req, res);
  },
});

// ETag middleware for conditional requests
export const etagMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const originalSend = res.send;
  const originalJson = res.json;
  
  // Override res.send to add ETag
  res.send = function(body: any) {
    if (body && typeof body === 'string' || Buffer.isBuffer(body)) {
      const etagValue = etag(body);
      this.set('ETag', etagValue);
      
      // Check if client has the same ETag
      const clientETag = req.get('If-None-Match');
      if (clientETag && clientETag === etagValue) {
        return this.status(304).end();
      }
    }
    
    return originalSend.call(this, body);
  };
  
  // Override res.json to add ETag
  res.json = function(obj: any) {
    if (obj) {
      const body = JSON.stringify(obj);
      const etagValue = etag(body);
      this.set('ETag', etagValue);
      
      // Check if client has the same ETag
      const clientETag = req.get('If-None-Match');
      if (clientETag && clientETag === etagValue) {
        return this.status(304).end();
      }
    }
    
    return originalJson.call(this, obj);
  };
  
  next();
};

// Cache control headers for different types of content
export const setCacheHeaders = (maxAge: number, isPublic = true, mustRevalidate = false) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    let cacheControl = isPublic ? 'public' : 'private';
    cacheControl += `, max-age=${maxAge}`;
    
    if (mustRevalidate) {
      cacheControl += ', must-revalidate';
    }
    
    res.set({
      'Cache-Control': cacheControl,
      'Vary': 'Accept-Encoding', // Important for compressed responses
    });
    
    next();
  };
};

// Performance monitoring middleware
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  req.startTime = startTime;
  req.performance = {
    start: startTime,
    dbQueries: 0,
    cacheHits: 0,
    cacheMisses: 0,
  };
  
  // Override res.end to log performance metrics
  const originalEnd = res.end;
  res.end = function(chunk?: any, encoding?: any) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    const path = req.path;
    const method = req.method;
    const statusCode = res.statusCode;
    
    // Only log API requests and public site requests
    if (path.startsWith('/api') || path.startsWith('/site')) {
      const performance = req.performance;
      let logLine = `${method} ${path} ${statusCode} ${duration}ms`;
      
      if (performance) {
        logLine += ` [DB:${performance.dbQueries} Cache:${performance.cacheHits}/${performance.cacheHits + performance.cacheMisses}]`;
      }
      
      // Color coding based on response time
      if (duration > 2000) {
        console.log(`🔴 SLOW: ${logLine}`);
      } else if (duration > 1000) {
        console.log(`🟡 WARN: ${logLine}`);
      } else if (duration > 500) {
        console.log(`🟢 OK: ${logLine}`);
      } else {
        console.log(`⚡ FAST: ${logLine}`);
      }
      
      // Log slow database queries
      if (performance && performance.dbQueries > 5) {
        console.log(`🔍 HIGH DB USAGE: ${path} made ${performance.dbQueries} database queries`);
      }
      
      // Log low cache hit rates
      const totalCacheRequests = performance?.cacheHits + performance?.cacheMisses;
      if (totalCacheRequests > 0) {
        const hitRate = (performance.cacheHits / totalCacheRequests) * 100;
        if (hitRate < 60) {
          console.log(`💾 LOW CACHE HIT RATE: ${path} has ${hitRate.toFixed(1)}% cache hit rate`);
        }
      }
    }
    
    return originalEnd.call(this, chunk, encoding);
  };
  
  next();
};

// Utility function to track database queries
export const trackDbQuery = (req: Request): void => {
  if (req.performance) {
    req.performance.dbQueries++;
  }
};

// Utility function to track cache hits
export const trackCacheHit = (req: Request): void => {
  if (req.performance) {
    req.performance.cacheHits++;
  }
};

// Utility function to track cache misses
export const trackCacheMiss = (req: Request): void => {
  if (req.performance) {
    req.performance.cacheMisses++;
  }
};

// Preload headers for critical resources
export const addPreloadHeaders = (resources: Array<{ href: string; as: string; type?: string }>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const preloadHeaders = resources
      .map(resource => {
        let header = `<${resource.href}>; rel=preload; as=${resource.as}`;
        if (resource.type) {
          header += `; type=${resource.type}`;
        }
        return header;
      })
      .join(', ');
    
    if (preloadHeaders) {
      res.set('Link', preloadHeaders);
    }
    
    next();
  };
};

// Security headers for better performance and security
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  // Environment-appropriate CSP configuration
  const cspPolicies = [
    "default-src 'self'",
    // Script sources - more restrictive in production
    isDevelopment 
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://www.googletagmanager.com https://js.stripe.com"
      : "script-src 'self' https://fonts.googleapis.com https://www.googletagmanager.com https://js.stripe.com",
    // Style sources - restrict unsafe-inline in production
    isDevelopment
      ? "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"
      : "style-src 'self' https://fonts.googleapis.com",
    // Font sources
    "font-src 'self' https://fonts.gstatic.com",
    // Connect sources - CRITICAL: Include required third-party endpoints
    "connect-src 'self' https://www.google-analytics.com https://www.googletagmanager.com https://api.stripe.com https://js.stripe.com https://fonts.googleapis.com https://fonts.gstatic.com",
    // Image sources
    "img-src 'self' data: https:",
    // Frame sources for Stripe
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com"
  ];
  
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // Content Security Policy with proper third-party support
    'Content-Security-Policy': cspPolicies.join('; '),
  });
  
  next();
};

// Cache headers for different types of responses
export const publicSalonCacheHeaders = setCacheHeaders(300, true, true); // 5 minutes for public salon data
export const staticAssetCacheHeaders = setCacheHeaders(86400, true, false); // 24 hours for static assets
export const apiCacheHeaders = setCacheHeaders(60, false, true); // 1 minute for API responses