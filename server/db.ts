/**
 * PostgreSQL Database Connection (Replit - Neon)
 * 
 * To use this file:
 * 1. Rename this file to db.ts (remove "_pgsql")
 * 2. Or: cp server/db_pgsql.ts server/db.ts
 * 3. Restart: npm run dev
 */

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

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
