import type { Response, NextFunction } from "express";
import type { SiteRequest } from "./siteResolver";
import { storage } from "../storage";

interface SEOData {
  title?: string;
  description?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  canonical?: string;
}

interface PageSEOData extends SEOData {
  pageName?: string;
}

/**
 * Default SEO templates for different page types
 */
const DEFAULT_PAGE_SEO: Record<string, Partial<SEOData>> = {
  home: {
    title: "{salonName} - Beauty & Wellness Services",
    description: "Experience premium beauty and wellness services at {salonName}. Book your appointment today for professional treatments in a relaxing atmosphere.",
    ogType: "website"
  },
  services: {
    title: "Services - {salonName}",
    description: "Discover our full range of beauty and wellness services at {salonName}. From haircuts to spa treatments, we offer professional care tailored to you.",
    ogType: "website"
  },
  about: {
    title: "About Us - {salonName}",
    description: "Learn about {salonName}, our experienced team, and our commitment to providing exceptional beauty and wellness services.",
    ogType: "website"
  },
  booking: {
    title: "Book Appointment - {salonName}",
    description: "Schedule your appointment at {salonName}. Easy online booking for all our beauty and wellness services.",
    ogType: "website"
  }
};

/**
 * Extract page type from request path
 */
function getPageType(path: string): string {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 2) return 'home'; // /site/:slug
  if (segments.length === 3) return segments[2]; // /site/:slug/services
  return 'custom';
}

/**
 * Replace template variables in SEO strings
 */
function replaceSEOTemplateVars(template: string, salon: any, pageType: string): string {
  return template
    .replace(/\{salonName\}/g, salon.name || 'Beauty Salon')
    .replace(/\{salonDescription\}/g, salon.description || '')
    .replace(/\{pageType\}/g, pageType)
    .replace(/\{salonAddress\}/g, salon.address || '')
    .replace(/\{salonPhone\}/g, salon.phone || '');
}

/**
 * Generate complete SEO data for a page
 */
async function generateSEOData(salonId: string, salon: any, pageType: string, baseUrl: string): Promise<PageSEOData> {
  try {
    // Get salon site data including custom SEO settings
    const salonSite = await storage.getSalonSiteBySalonId(salonId);
    const customSEO = salonSite?.seo as SEOData || {};
    
    // Get default template for page type
    const defaultTemplate = DEFAULT_PAGE_SEO[pageType] || DEFAULT_PAGE_SEO.home;
    
    // Merge default template with custom SEO data
    const mergedSEO: SEOData = {
      ...defaultTemplate,
      ...customSEO
    };

    // Replace template variables
    const processedSEO: PageSEOData = {};
    Object.entries(mergedSEO).forEach(([key, value]) => {
      if (typeof value === 'string') {
        processedSEO[key as keyof SEOData] = replaceSEOTemplateVars(value, salon, pageType);
      } else {
        processedSEO[key as keyof SEOData] = value;
      }
    });

    // Set default Open Graph URL if not provided
    if (!processedSEO.ogUrl) {
      processedSEO.ogUrl = `${baseUrl}/site/${salon.slug}${pageType === 'home' ? '' : '/' + pageType}`;
    }

    // Set default canonical URL if not provided
    if (!processedSEO.canonical) {
      processedSEO.canonical = processedSEO.ogUrl;
    }

    // Ensure og values mirror standard values if not set
    if (!processedSEO.ogTitle && processedSEO.title) {
      processedSEO.ogTitle = processedSEO.title;
    }
    if (!processedSEO.ogDescription && processedSEO.description) {
      processedSEO.ogDescription = processedSEO.description;
    }

    // Set Twitter card defaults
    if (!processedSEO.twitterCard) {
      processedSEO.twitterCard = 'summary_large_image';
    }
    if (!processedSEO.twitterTitle && processedSEO.title) {
      processedSEO.twitterTitle = processedSEO.title;
    }
    if (!processedSEO.twitterDescription && processedSEO.description) {
      processedSEO.twitterDescription = processedSEO.description;
    }

    processedSEO.pageName = pageType;
    return processedSEO;
  } catch (error) {
    console.error('Error generating SEO data:', error);
    
    // Return basic fallback SEO data
    return {
      title: `${salon.name || 'Beauty Salon'}`,
      description: `Experience professional beauty services at ${salon.name || 'our salon'}.`,
      pageName: pageType,
      ogType: 'website'
    };
  }
}

/**
 * Convert SEO data to HTML meta tags
 */
function generateMetaTags(seoData: PageSEOData): string {
  const tags: string[] = [];

  // Basic meta tags
  if (seoData.title) {
    tags.push(`<title>${escapeHtml(seoData.title)}</title>`);
  }
  if (seoData.description) {
    tags.push(`<meta name="description" content="${escapeHtml(seoData.description)}">`);
  }
  if (seoData.keywords) {
    tags.push(`<meta name="keywords" content="${escapeHtml(seoData.keywords)}">`);
  }
  if (seoData.canonical) {
    tags.push(`<link rel="canonical" href="${escapeHtml(seoData.canonical)}">`);
  }

  // Open Graph tags
  if (seoData.ogTitle) {
    tags.push(`<meta property="og:title" content="${escapeHtml(seoData.ogTitle)}">`);
  }
  if (seoData.ogDescription) {
    tags.push(`<meta property="og:description" content="${escapeHtml(seoData.ogDescription)}">`);
  }
  if (seoData.ogImage) {
    tags.push(`<meta property="og:image" content="${escapeHtml(seoData.ogImage)}">`);
  }
  if (seoData.ogUrl) {
    tags.push(`<meta property="og:url" content="${escapeHtml(seoData.ogUrl)}">`);
  }
  if (seoData.ogType) {
    tags.push(`<meta property="og:type" content="${escapeHtml(seoData.ogType)}">`);
  }

  // Twitter Card tags
  if (seoData.twitterCard) {
    tags.push(`<meta name="twitter:card" content="${escapeHtml(seoData.twitterCard)}">`);
  }
  if (seoData.twitterTitle) {
    tags.push(`<meta name="twitter:title" content="${escapeHtml(seoData.twitterTitle)}">`);
  }
  if (seoData.twitterDescription) {
    tags.push(`<meta name="twitter:description" content="${escapeHtml(seoData.twitterDescription)}">`);
  }
  if (seoData.twitterImage) {
    tags.push(`<meta name="twitter:image" content="${escapeHtml(seoData.twitterImage)}">`);
  }

  return tags.join('\n    ');
}

/**
 * Simple HTML escaping for meta tag content
 */
function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Middleware to inject SEO meta tags for salon pages
 * This should be used after the siteResolver middleware
 */
export const seoInjection = async (req: SiteRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Only process GET requests for HTML content
    if (req.method !== 'GET') {
      return next();
    }

    // Must have salon data from siteResolver middleware
    if (!req.salonId || !req.salon) {
      return next();
    }

    const pageType = getPageType(req.path);
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    // Generate SEO data for this page
    const seoData = await generateSEOData(req.salonId, req.salon, pageType, baseUrl);

    // Store SEO data in request for use by route handlers
    req.seoData = seoData;

    // Override res.send to inject meta tags if HTML content
    const originalSend = res.send;
    res.send = function(body: any) {
      // Only modify HTML responses
      if (typeof body === 'string' && body.includes('<!DOCTYPE html>')) {
        const metaTags = generateMetaTags(seoData);
        
        // Inject meta tags into the head section
        body = body.replace(
          /<head>/i,
          `<head>\n    ${metaTags}`
        );
      }
      
      return originalSend.call(this, body);
    };

    next();
  } catch (error) {
    console.error('SEO injection error:', error);
    // Don't block the request on SEO errors
    next();
  }
};

// Extend the SiteRequest interface to include SEO data
declare module "./siteResolver" {
  interface SiteRequest {
    seoData?: PageSEOData;
  }
}