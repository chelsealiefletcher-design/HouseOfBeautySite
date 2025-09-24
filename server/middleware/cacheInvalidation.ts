import { salonCache } from "../services/cache";

// Enhanced cache invalidation service for admin operations
export class CacheInvalidationService {
  
  // Invalidate all salon-related caches
  static invalidateSalonCache(salonId: string, salonSlug?: string): void {
    console.log(`🗑️ Invalidating all caches for salon: ${salonId} (${salonSlug || 'unknown slug'})`);
    
    // Invalidate comprehensive salon cache
    salonCache.invalidateAllSalonData(salonId, salonSlug);
    
    // Log cache invalidation for monitoring
    this.logCacheInvalidation('salon', salonId, salonSlug);
  }

  // Invalidate services cache when services are updated
  static invalidateServicesCache(salonId: string, salonSlug?: string): void {
    console.log(`🛍️ Invalidating services cache for salon: ${salonId}`);
    
    salonCache.invalidateServices(salonId);
    
    // Also invalidate public data that might include services
    const publicKeys = [
      `basePageData-${salonId}`,
      `services-${salonId}`,
      `booking-${salonId}`
    ];
    
    publicKeys.forEach(key => salonCache.invalidatePublicData(key));
    
    this.logCacheInvalidation('services', salonId, salonSlug);
  }

  // Invalidate staff cache when staff is updated  
  static invalidateStaffCache(salonId: string, salonSlug?: string): void {
    console.log(`👥 Invalidating staff cache for salon: ${salonId}`);
    
    salonCache.invalidateStaff(salonId);
    
    // Also invalidate public data that might include staff
    const publicKeys = [
      `basePageData-${salonId}`,
      `about-${salonId}`,
      `booking-${salonId}`
    ];
    
    publicKeys.forEach(key => salonCache.invalidatePublicData(key));
    
    this.logCacheInvalidation('staff', salonId, salonSlug);
  }

  // Invalidate site configuration cache
  static invalidateSiteCache(salonId: string, salonSlug?: string): void {
    console.log(`🎨 Invalidating site cache for salon: ${salonId}`);
    
    salonCache.invalidateSalonSite(salonId);
    
    // Invalidate all public data since site config affects all pages
    const publicKeys = [
      `basePageData-${salonId}`,
      `home-${salonId}`,
      `services-${salonId}`,
      `about-${salonId}`,
      `booking-${salonId}`
    ];
    
    publicKeys.forEach(key => salonCache.invalidatePublicData(key));
    
    this.logCacheInvalidation('site', salonId, salonSlug);
  }

  // Invalidate pages cache when pages are updated
  static invalidatePagesCache(salonId: string, salonSlug?: string): void {
    console.log(`📄 Invalidating pages cache for salon: ${salonId}`);
    
    salonCache.invalidateSalonPages(salonId);
    
    // Invalidate public data that might include pages
    const publicKeys = [
      `basePageData-${salonId}`,
      `home-${salonId}`,
      `services-${salonId}`,
      `about-${salonId}`,
      `booking-${salonId}`
    ];
    
    publicKeys.forEach(key => salonCache.invalidatePublicData(key));
    
    this.logCacheInvalidation('pages', salonId, salonSlug);
  }

  // Log cache invalidation for monitoring
  private static logCacheInvalidation(type: string, salonId: string, salonSlug?: string): void {
    const timestamp = new Date().toISOString();
    console.log(`📊 Cache Invalidation [${timestamp}]: Type=${type}, SalonID=${salonId}, Slug=${salonSlug || 'N/A'}`);
    
    // In production, this could be sent to a monitoring service
    if (typeof window !== 'undefined' && (window as any).__CACHE_INVALIDATION_LOG__) {
      (window as any).__CACHE_INVALIDATION_LOG__.push({
        timestamp,
        type,
        salonId,
        salonSlug
      });
    }
  }

  // Get cache performance metrics
  static getCacheMetrics(): any {
    const cacheInfo = salonCache.getCacheInfo();
    const overall = salonCache.getOverallStats();
    
    return {
      ...cacheInfo,
      timestamp: new Date().toISOString(),
      summary: {
        totalHitRate: overall.hitRate.toFixed(2) + '%',
        totalRequests: overall.hits + overall.misses,
        recommendation: overall.hitRate >= 80 ? '✅ Excellent' : 
                      overall.hitRate >= 60 ? '⚠️ Good' : 
                      '❌ Needs Optimization'
      }
    };
  }

  // Warm cache for popular salons (can be called during off-peak hours)
  static async warmPopularSalonsCache(salonIds: string[]): Promise<void> {
    console.log(`🔥 Warming cache for ${salonIds.length} salons...`);
    
    // This would typically be integrated with actual data loading
    // For now, we just prepare the cache infrastructure
    const startTime = Date.now();
    
    try {
      // Here you would load and cache the most important data for popular salons
      console.log(`✅ Cache warming completed in ${Date.now() - startTime}ms`);
    } catch (error) {
      console.error('❌ Cache warming failed:', error);
    }
  }
}

// Export utility functions for easy use in routes
export const invalidateSalonCache = CacheInvalidationService.invalidateSalonCache;
export const invalidateServicesCache = CacheInvalidationService.invalidateServicesCache;
export const invalidateStaffCache = CacheInvalidationService.invalidateStaffCache;
export const invalidateSiteCache = CacheInvalidationService.invalidateSiteCache;
export const invalidatePagesCache = CacheInvalidationService.invalidatePagesCache;
export const getCacheMetrics = CacheInvalidationService.getCacheMetrics;