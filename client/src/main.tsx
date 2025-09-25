import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { queryClient } from "./lib/queryClient";
import SafeApp from "./App-Safe";
import { ThemeProvider } from "./providers/ThemeProvider";
import { initGA } from "./lib/analytics";
import { salonServiceWorker } from "./lib/serviceWorker";
import "./index.css";

// Initialize analytics
initGA();

// Register service worker for offline caching and performance
if ('serviceWorker' in navigator) {
  salonServiceWorker.register().then((result) => {
    if (result.success) {
      console.log('✅ Service Worker registered for offline caching');
      
      // Setup offline/online handling
      salonServiceWorker.setupOfflineHandling();
    } else {
      console.warn('⚠️ Service Worker registration failed:', result.error);
    }
  });
}

// Ensure DOM is fully loaded before React initialization
function initializeApp() {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    console.error("Root element not found");
    return;
  }

  const root = createRoot(rootElement);
  
  // Render with proper error boundary for context issues
  root.render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SafeApp />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
