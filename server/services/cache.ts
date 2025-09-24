import { LRUCache } from "lru-cache";
import type { Salon, SalonSite, SalonPage, Service, StaffMember } from "@shared/schema";

// Performance monitoring interface
export interface CacheStats {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  hitRate: number;
}

// Cache configuration interface
interface CacheConfig {
  maxSize: number;
  ttl: number; // in milliseconds
  updateAgeOnGet: boolean;
}

// Cache entry with metadata
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  lastAccessed: number;
}

// Comprehensive caching service for salon data
class SalonCacheService {
  // Different cache instances for different data types with optimized TTLs
  private salonsCache: LRUCache<string, CacheEntry<Salon>>;
  private salonSitesCache: LRUCache<string, CacheEntry<SalonSite>>;
  private salonPagesCache: LRUCache<string, CacheEntry<SalonPage[]>>;
  private servicesCache: LRUCache<string, CacheEntry<Service[]>>;
  private staffCache: LRUCache<string, CacheEntry<StaffMember[]>>;
  private publicDataCache: LRUCache<string, CacheEntry<any>>;

  // Performance tracking
  private stats: Map<string, CacheStats> = new Map();

  constructor() {
    // Salon data cache - longer TTL since it changes less frequently
    this.salonsCache = new LRUCache({
      max: 1000,
      ttl: 10 * 60 * 1000, // 10 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Salon sites cache - moderate TTL for website configuration
    this.salonSitesCache = new LRUCache({
      max: 1000,
      ttl: 8 * 60 * 1000, // 8 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Salon pages cache - moderate TTL for page content
    this.salonPagesCache = new LRUCache({
      max: 2000,
      ttl: 6 * 60 * 1000, // 6 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Services cache - shorter TTL since pricing may change frequently
    this.servicesCache = new LRUCache({
      max: 1000,
      ttl: 5 * 60 * 1000, // 5 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Staff cache - moderate TTL for staff information
    this.staffCache = new LRUCache({
      max: 500,
      ttl: 8 * 60 * 1000, // 8 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Public data cache - for aggregated public responses
    this.publicDataCache = new LRUCache({
      max: 3000,
      ttl: 5 * 60 * 1000, // 5 minutes
      updateAgeOnGet: true,
      allowStale: false,
    });

    // Initialize stats for all cache types
    this.initializeStats([
      'salons',
      'salonSites', 
      'salonPages',
      'services',
      'staff',
      'publicData'
    ]);
  }

  private initializeStats(cacheTypes: string[]): void {
    cacheTypes.forEach(type => {
      this.stats.set(type, {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        hitRate: 0,
      });
    });
  }

  private updateStats(cacheType: string, operation: 'hit' | 'miss' | 'set' | 'delete'): void {
    const stats = this.stats.get(cacheType);
    if (!stats) return;

    stats[operation === 'hit' ? 'hits' : operation === 'miss' ? 'misses' : operation === 'set' ? 'sets' : 'deletes']++;
    
    // Calculate hit rate
    const total = stats.hits + stats.misses;
    stats.hitRate = total > 0 ? (stats.hits / total) * 100 : 0;
    
    this.stats.set(cacheType, stats);
  }

  private createCacheEntry<T>(data: T): CacheEntry<T> {
    const now = Date.now();
    return {
      data,
      timestamp: now,
      lastAccessed: now,
    };
  }

  private getCacheEntry<T>(cache: LRUCache<string, CacheEntry<T>>, key: string): T | null {
    const entry = cache.get(key);
    if (entry) {
      entry.lastAccessed = Date.now();
      return entry.data;
    }
    return null;
  }

  // Salon caching methods
  setSalon(slug: string, salon: Salon): void {
    this.salonsCache.set(slug, this.createCacheEntry(salon));
    this.updateStats('salons', 'set');
  }

  getSalon(slug: string): Salon | null {
    const result = this.getCacheEntry(this.salonsCache, slug);
    this.updateStats('salons', result ? 'hit' : 'miss');
    return result;
  }

  invalidateSalon(slug: string): void {
    this.salonsCache.delete(slug);
    this.updateStats('salons', 'delete');
  }

  // Salon site caching methods
  setSalonSite(salonId: string, salonSite: SalonSite): void {
    this.salonSitesCache.set(salonId, this.createCacheEntry(salonSite));
    this.updateStats('salonSites', 'set');
  }

  getSalonSite(salonId: string): SalonSite | null {
    const result = this.getCacheEntry(this.salonSitesCache, salonId);
    this.updateStats('salonSites', result ? 'hit' : 'miss');
    return result;
  }

  invalidateSalonSite(salonId: string): void {
    this.salonSitesCache.delete(salonId);
    this.updateStats('salonSites', 'delete');
  }

  // Salon pages caching methods
  setSalonPages(salonId: string, pages: SalonPage[]): void {
    this.salonPagesCache.set(salonId, this.createCacheEntry(pages));
    this.updateStats('salonPages', 'set');
  }

  getSalonPages(salonId: string): SalonPage[] | null {
    const result = this.getCacheEntry(this.salonPagesCache, salonId);
    this.updateStats('salonPages', result ? 'hit' : 'miss');
    return result;
  }

  invalidateSalonPages(salonId: string): void {
    this.salonPagesCache.delete(salonId);
    this.updateStats('salonPages', 'delete');
  }

  // Services caching methods
  setServices(salonId: string, services: Service[]): void {
    this.servicesCache.set(salonId, this.createCacheEntry(services));
    this.updateStats('services', 'set');
  }

  getServices(salonId: string): Service[] | null {
    const result = this.getCacheEntry(this.servicesCache, salonId);
    this.updateStats('services', result ? 'hit' : 'miss');
    return result;
  }

  invalidateServices(salonId: string): void {
    this.servicesCache.delete(salonId);
    this.updateStats('services', 'delete');
  }

  // Staff caching methods
  setStaff(salonId: string, staff: StaffMember[]): void {
    this.staffCache.set(salonId, this.createCacheEntry(staff));
    this.updateStats('staff', 'set');
  }

  getStaff(salonId: string): StaffMember[] | null {
    const result = this.getCacheEntry(this.staffCache, salonId);
    this.updateStats('staff', result ? 'hit' : 'miss');
    return result;
  }

  invalidateStaff(salonId: string): void {
    this.staffCache.delete(salonId);
    this.updateStats('staff', 'delete');
  }

  // Public data caching methods (for aggregated responses)
  setPublicData(key: string, data: any): void {
    this.publicDataCache.set(key, this.createCacheEntry(data));
    this.updateStats('publicData', 'set');
  }

  getPublicData(key: string): any | null {
    const result = this.getCacheEntry(this.publicDataCache, key);
    this.updateStats('publicData', result ? 'hit' : 'miss');
    return result;
  }

  invalidatePublicData(key: string): void {
    this.publicDataCache.delete(key);
    this.updateStats('publicData', 'delete');
  }

  // Cache invalidation by salon (invalidates all related data)
  invalidateAllSalonData(salonId: string, salonSlug?: string): void {
    if (salonSlug) {
      this.invalidateSalon(salonSlug);
    }
    this.invalidateSalonSite(salonId);
    this.invalidateSalonPages(salonId);
    this.invalidateServices(salonId);
    this.invalidateStaff(salonId);
    
    // Invalidate public data that might contain this salon's data
    const publicDataKeys = Array.from(this.publicDataCache.keys())
      .filter(key => key.includes(salonId) || (salonSlug && key.includes(salonSlug)));
    
    publicDataKeys.forEach(key => this.invalidatePublicData(key));
  }

  // Cache warming methods
  async warmCache(salon: Salon, salonSite?: SalonSite, pages?: SalonPage[], services?: Service[], staff?: StaffMember[]): Promise<void> {
    this.setSalon(salon.slug, salon);
    
    if (salonSite) {
      this.setSalonSite(salon.id, salonSite);
    }
    
    if (pages) {
      this.setSalonPages(salon.id, pages);
    }
    
    if (services) {
      this.setServices(salon.id, services);
    }
    
    if (staff) {
      this.setStaff(salon.id, staff);
    }
  }

  // Performance monitoring
  getStats(): Map<string, CacheStats> {
    return new Map(this.stats);
  }

  getOverallStats(): CacheStats {
    let totalHits = 0;
    let totalMisses = 0;
    let totalSets = 0;
    let totalDeletes = 0;

    for (const stats of this.stats.values()) {
      totalHits += stats.hits;
      totalMisses += stats.misses;
      totalSets += stats.sets;
      totalDeletes += stats.deletes;
    }

    const total = totalHits + totalMisses;
    return {
      hits: totalHits,
      misses: totalMisses,
      sets: totalSets,
      deletes: totalDeletes,
      hitRate: total > 0 ? (totalHits / total) * 100 : 0,
    };
  }

  // Cache status and diagnostics
  getCacheInfo(): any {
    return {
      salons: {
        size: this.salonsCache.size,
        maxSize: this.salonsCache.max,
        stats: this.stats.get('salons'),
      },
      salonSites: {
        size: this.salonSitesCache.size,
        maxSize: this.salonSitesCache.max,
        stats: this.stats.get('salonSites'),
      },
      salonPages: {
        size: this.salonPagesCache.size,
        maxSize: this.salonPagesCache.max,
        stats: this.stats.get('salonPages'),
      },
      services: {
        size: this.servicesCache.size,
        maxSize: this.servicesCache.max,
        stats: this.stats.get('services'),
      },
      staff: {
        size: this.staffCache.size,
        maxSize: this.staffCache.max,
        stats: this.stats.get('staff'),
      },
      publicData: {
        size: this.publicDataCache.size,
        maxSize: this.publicDataCache.max,
        stats: this.stats.get('publicData'),
      },
      overall: this.getOverallStats(),
    };
  }

  // Clear all caches (useful for development or emergency situations)
  clearAll(): void {
    this.salonsCache.clear();
    this.salonSitesCache.clear();
    this.salonPagesCache.clear();
    this.servicesCache.clear();
    this.staffCache.clear();
    this.publicDataCache.clear();
    
    // Reset stats
    this.initializeStats([
      'salons',
      'salonSites', 
      'salonPages',
      'services',
      'staff',
      'publicData'
    ]);
  }
}

// Export singleton instance
export const salonCache = new SalonCacheService();

// Export utility functions for cache invalidation
export function invalidatePublicSalonCache(slug: string): void {
  // This function is used in routes.ts for compatibility
  salonCache.invalidateSalon(slug);
}

// Advanced cache warming for popular salons
export async function warmPopularSalons(salons: Salon[]): Promise<void> {
  const promises = salons.map(async (salon) => {
    // This would be called with full salon data if available
    await salonCache.warmCache(salon);
  });
  
  await Promise.all(promises);
}

// Middleware-friendly cache key generators
export function generateCacheKey(route: string, params: Record<string, any>): string {
  const sortedParams = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  
  return sortedParams ? `${route}?${sortedParams}` : route;
}