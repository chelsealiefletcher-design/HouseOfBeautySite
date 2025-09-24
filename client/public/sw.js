// Service Worker for offline caching of salon websites
// Version 1.0.0

const CACHE_VERSION = 'salon-sw-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

// Cache expiration times
const CACHE_EXPIRATION = {
  static: 24 * 60 * 60 * 1000, // 24 hours
  dynamic: 5 * 60 * 1000, // 5 minutes
  images: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// Static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/assets/index.js',
  '/assets/index.css',
  '/index.html',
  // Add other critical static assets
];

// API endpoints that should be cached
const CACHE_API_PATTERNS = [
  /\/site\/[^\/]+$/,           // Salon homepages
  /\/site\/[^\/]+\/services$/,  // Services pages
  /\/site\/[^\/]+\/about$/,     // About pages
  /\/site\/[^\/]+\/page\/[^\/]+$/, // Custom pages
];

// Image file extensions to cache
const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp|svg|ico)$/i;

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      console.log('📦 Service Worker: Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    }).catch((error) => {
      console.error('❌ Service Worker: Failed to cache static assets:', error);
    })
  );
  
  // Force activation of new service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Delete old cache versions
          if (cacheName.startsWith('salon-sw-') && cacheName !== STATIC_CACHE && 
              cacheName !== DYNAMIC_CACHE && cacheName !== IMAGE_CACHE) {
            console.log('🗑️ Service Worker: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  // Take control of all pages
  self.clients.claim();
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip cross-origin requests (except for same-origin API calls)
  if (url.origin !== self.location.origin) {
    return;
  }
  
  // Determine cache strategy based on request type
  if (isStaticAsset(url.pathname)) {
    // Static assets: Cache First strategy
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  } else if (isImage(url.pathname)) {
    // Images: Cache First with long expiration
    event.respondWith(cacheFirst(request, IMAGE_CACHE));
  } else if (isAPICall(url.pathname)) {
    // API calls: Stale While Revalidate strategy
    event.respondWith(staleWhileRevalidate(request, DYNAMIC_CACHE));
  } else {
    // Other requests: Network First strategy
    event.respondWith(networkFirst(request, DYNAMIC_CACHE));
  }
});

// Helper function to check if request is for static assets
function isStaticAsset(pathname) {
  return pathname.startsWith('/src/') || 
         pathname.startsWith('/assets/') ||
         pathname.endsWith('.js') ||
         pathname.endsWith('.css') ||
         pathname.endsWith('.html');
}

// Helper function to check if request is for images
function isImage(pathname) {
  return IMAGE_EXTENSIONS.test(pathname);
}

// Helper function to check if request is for API calls
function isAPICall(pathname) {
  return CACHE_API_PATTERNS.some(pattern => pattern.test(pathname));
}

// Cache First strategy - check cache first, fallback to network
async function cacheFirst(request, cacheName) {
  try {
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse && !isExpired(cachedResponse, cacheName)) {
      console.log('💾 Service Worker: Cache hit for:', request.url);
      return cachedResponse;
    }
    
    console.log('🌐 Service Worker: Cache miss, fetching from network:', request.url);
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Clone response and add timestamp before caching
      const responseToCache = cloneResponseWithTimestamp(networkResponse.clone());
      cache.put(request, responseToCache);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('❌ Service Worker: Cache First failed:', error);
    
    // Try to return cached version even if expired
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      console.log('📦 Service Worker: Returning expired cache for:', request.url);
      return cachedResponse;
    }
    
    // Return offline fallback
    return createOfflineResponse(request);
  }
}

// Network First strategy - try network first, fallback to cache
async function networkFirst(request, cacheName) {
  try {
    console.log('🌐 Service Worker: Network first for:', request.url);
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      const responseToCache = cloneResponseWithTimestamp(networkResponse.clone());
      cache.put(request, responseToCache);
    }
    
    return networkResponse;
  } catch (error) {
    console.log('💾 Service Worker: Network failed, trying cache for:', request.url);
    
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return offline fallback
    return createOfflineResponse(request);
  }
}

// Stale While Revalidate strategy - return cache immediately, update in background
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  // Start network request immediately (don't await)
  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse.ok) {
        const responseToCache = cloneResponseWithTimestamp(networkResponse.clone());
        cache.put(request, responseToCache);
      }
      return networkResponse;
    })
    .catch((error) => {
      console.log('🌐 Service Worker: Background fetch failed:', error);
    });
  
  // Return cached response if available, otherwise wait for network
  if (cachedResponse && !isExpired(cachedResponse, cacheName)) {
    console.log('💾 Service Worker: Stale cache hit for:', request.url);
    return cachedResponse;
  }
  
  console.log('🌐 Service Worker: No valid cache, waiting for network:', request.url);
  return networkPromise.then(response => {
    if (response && response.ok) {
      return response;
    }
    // If network fails and we have stale cache, return it
    return cachedResponse || createOfflineResponse(request);
  });
}

// Helper function to clone response and add cache timestamp
function cloneResponseWithTimestamp(response) {
  const headers = new Headers(response.headers);
  headers.set('sw-cache-time', Date.now().toString());
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers
  });
}

// Check if cached response is expired
function isExpired(response, cacheName) {
  const cacheTime = response.headers.get('sw-cache-time');
  if (!cacheTime) return false;
  
  const age = Date.now() - parseInt(cacheTime);
  const expiration = cacheName.includes('static') ? CACHE_EXPIRATION.static :
                    cacheName.includes('images') ? CACHE_EXPIRATION.images :
                    CACHE_EXPIRATION.dynamic;
  
  return age > expiration;
}

// Create offline fallback response
function createOfflineResponse(request) {
  const url = new URL(request.url);
  
  if (isAPICall(url.pathname)) {
    // For API calls, return a JSON error response
    return new Response(
      JSON.stringify({
        error: 'Offline',
        message: 'This content is not available offline. Please check your connection.',
        offline: true
      }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
  } else {
    // For HTML pages, return a simple offline page
    return new Response(
      `<!DOCTYPE html>
       <html>
         <head>
           <title>Offline - Salon</title>
           <style>
             body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
             .offline { max-width: 400px; margin: 0 auto; }
             h1 { color: #666; }
             p { color: #999; }
           </style>
         </head>
         <body>
           <div class="offline">
             <h1>You're Offline</h1>
             <p>This page isn't available offline. Please check your connection and try again.</p>
           </div>
         </body>
       </html>`,
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: {
          'Content-Type': 'text/html'
        }
      }
    );
  }
}

// Listen for cache cleanup messages from main thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAN_CACHE') {
    console.log('🧹 Service Worker: Cleaning cache...');
    
    event.waitUntil(
      Promise.all([
        caches.delete(DYNAMIC_CACHE),
        caches.delete(IMAGE_CACHE)
      ]).then(() => {
        console.log('✅ Service Worker: Cache cleaned');
        event.ports[0].postMessage({ success: true });
      }).catch((error) => {
        console.error('❌ Service Worker: Cache cleanup failed:', error);
        event.ports[0].postMessage({ success: false, error: error.message });
      })
    );
  }
});