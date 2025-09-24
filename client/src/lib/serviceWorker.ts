// Service Worker registration and management

export interface ServiceWorkerRegistrationResult {
  success: boolean;
  registration?: ServiceWorkerRegistration;
  error?: string;
}

// Register service worker for offline caching
export async function registerServiceWorker(): Promise<ServiceWorkerRegistrationResult> {
  if (!('serviceWorker' in navigator)) {
    console.log('🚫 Service Worker not supported');
    return { success: false, error: 'Service Worker not supported' };
  }

  try {
    console.log('🔧 Registering Service Worker...');
    
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/', // Cache all routes
    });

    console.log('✅ Service Worker registered successfully');
    
    // Handle service worker updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        console.log('📦 New Service Worker installing...');
        
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('🔄 New Service Worker installed, reload for updates');
            
            // Notify user about update
            if (window.confirm('A new version is available. Reload to update?')) {
              window.location.reload();
            }
          }
        });
      }
    });

    return { success: true, registration };
  } catch (error) {
    console.error('❌ Service Worker registration failed:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Unregister service worker
export async function unregisterServiceWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      const result = await registration.unregister();
      console.log('🗑️ Service Worker unregistered:', result);
      return result;
    }
    return false;
  } catch (error) {
    console.error('❌ Service Worker unregistration failed:', error);
    return false;
  }
}

// Clean cache through service worker
export async function cleanCache(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration && registration.active) {
      return new Promise((resolve) => {
        const messageChannel = new MessageChannel();
        
        messageChannel.port1.onmessage = (event) => {
          resolve(event.data.success);
        };
        
        registration.active!.postMessage(
          { type: 'CLEAN_CACHE' },
          [messageChannel.port2]
        );
      });
    }
    return false;
  } catch (error) {
    console.error('❌ Cache cleanup failed:', error);
    return false;
  }
}

// Check if app is running offline
export function isOffline(): boolean {
  return !navigator.onLine;
}

// Listen for online/offline changes
export function setupOfflineHandling(): void {
  const updateOnlineStatus = () => {
    const isOnline = navigator.onLine;
    document.body.classList.toggle('offline', !isOnline);
    
    // Dispatch custom event for components to listen
    window.dispatchEvent(new CustomEvent('connection-change', {
      detail: { isOnline }
    }));
    
    console.log(isOnline ? '🌐 App is online' : '📴 App is offline');
  };

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  
  // Initial status check
  updateOnlineStatus();
}

// Service worker utilities for salon apps
export const salonServiceWorker = {
  register: registerServiceWorker,
  unregister: unregisterServiceWorker,
  cleanCache,
  isOffline,
  setupOfflineHandling,
  
  // Prefetch salon data for offline access
  async prefetchSalonData(salonSlug: string): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      return false;
    }

    try {
      // Prefetch key salon pages
      const urlsToPrefetch = [
        `/site/${salonSlug}`,
        `/site/${salonSlug}/services`,
        `/site/${salonSlug}/about`,
        `/site/${salonSlug}/booking`,
      ];

      const prefetchPromises = urlsToPrefetch.map(url => 
        fetch(url, { credentials: 'include' }).catch(console.error)
      );

      await Promise.all(prefetchPromises);
      console.log(`📦 Prefetched data for salon: ${salonSlug}`);
      return true;
    } catch (error) {
      console.error('❌ Salon data prefetch failed:', error);
      return false;
    }
  }
};