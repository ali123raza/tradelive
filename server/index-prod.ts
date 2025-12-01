import fs from "node:fs";
import path from "node:path";
import { type Server } from "node:http";

import express, { type Express } from "express";
import runApp from "./app";

// Load .env file manually (lightweight, no external dependency)
function loadEnv() {
  // Try multiple paths
  const envPaths = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(import.meta.dirname, ".env"),
    "/tradelive.us/.env",
    "/var/www/vhosts/viptrade.cc/tradelive.us/.env",
  ];

  console.log(`[ENV DEBUG] Current working directory: ${process.cwd()}`);
  console.log(`[ENV DEBUG] App directory: ${import.meta.dirname}`);
  
  for (const envPath of envPaths) {
    console.log(`[ENV DEBUG] Checking: ${envPath}`);
    if (fs.existsSync(envPath)) {
      console.log(`[ENV] ✓ Loading from: ${envPath}`);
      const envContent = fs.readFileSync(envPath, "utf-8");
      const lines = envContent.split("\n");
      let loaded = 0;
      
      lines.forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const eqIndex = trimmed.indexOf("=");
          if (eqIndex > 0) {
            const key = trimmed.substring(0, eqIndex);
            const value = trimmed.substring(eqIndex + 1).replace(/^["']|["']$/g, "");
            if (key && !process.env[key]) {
              process.env[key] = value;
              loaded++;
            }
          }
        }
      });
      
      console.log(`[ENV] Loaded ${loaded} variables from .env`);
      return;
    }
  }

  console.error("[ENV] ✗ No .env file found at any path!");
  console.error("[ENV] DATABASE_URL:", process.env.DATABASE_URL ? "EXISTS" : "MISSING");
  throw new Error("Cannot find .env file or DATABASE_URL environment variable");
}

loadEnv();

export async function serveStatic(app: Express, _server: Server) {
  const distPath = path.resolve(import.meta.dirname, "public");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

(async () => {
  await runApp(serveStatic);
})();
