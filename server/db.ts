import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Improved pool configuration for Neon serverless
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 20,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  maxUses: 7500,
  allowExitOnIdle: true
});

// Handle pool errors gracefully
pool.on('error', (err) => {
  console.log('Database pool error:', err.message);
  // Don't exit the process - let the pool handle reconnection
});

export const db = drizzle({ client: pool, schema });