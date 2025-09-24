import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { queryClient } from "./lib/queryClient";
import App from "./App";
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

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <App />
      <Toaster />
    </ThemeProvider>
  </QueryClientProvider>
);
