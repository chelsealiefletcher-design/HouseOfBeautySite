import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { publicRoutes } from "./publicRoutes";
import { RESERVED_PATHS } from "./middleware/siteResolver";
import { setupVite, serveStatic, log } from "./vite";
import { environmentConfig } from "./config/environment";
import { compressionMiddleware, securityHeaders } from "./middleware/performance";
import { errorHandler } from "./middleware/errorHandler";

// Global error handlers for debugging
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 UNHANDLED PROMISE REJECTION:', {
    reason,
    promise,
    stack: reason instanceof Error ? reason.stack : 'No stack'
  });
});

process.on('uncaughtException', (error) => {
  console.error('🚨 UNCAUGHT EXCEPTION:', {
    message: error.message,
    stack: error.stack
  });
});

const app = express();

// Configure proxy trust for proper IP handling (SECURITY FIX)
app.set('trust proxy', true);

// Apply global performance middleware
app.use(compressionMiddleware);
app.use(securityHeaders);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Path conflict prevention middleware (MOVED TO TOP-LEVEL)
// Ensure reserved paths are not accessible as salon slugs
app.use((req, res, next) => {
  const path = req.path;
  const segments = path.split('/').filter(Boolean);
  
  // Check if this is a site route that might conflict with reserved paths
  if (segments.length >= 2 && segments[0] === 'site') {
    const slug = segments[1];
    if (RESERVED_PATHS.includes(slug.toLowerCase())) {
      return res.status(404).json({ 
        message: "Page not found",
        error: "Reserved path conflict"
      });
    }
  }
  
  next();
});

// Mount public routes ONCE at top-level (CRITICAL FIX)
app.use('/', publicRoutes);

(async () => {
  // Environment configuration is now handled by the environment module
  // No need for dummy environment setup - proper configuration with graceful degradation

  const server = await registerRoutes(app);

  // Use enhanced error handler
  app.use(errorHandler);

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = environmentConfig.port;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
