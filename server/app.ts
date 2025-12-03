import { type Server } from "node:http";

import express, {
  type Express,
  type Request,
  Response,
  NextFunction,
} from "express";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { pool as pgPool } from "./db";
import cors from "cors";

import { registerRoutes } from "./routes";
import { logger } from "./logger";

const PostgresqlStore = ConnectPgSimple(session);

// Use canonical pool from `server/db.ts` (exported as `pool`).
// Some pool implementations (e.g. serverless adapters) may not
// expose the same event API; attach listeners safely.
try {
  (pgPool as any).on('error', (err: any) => {
    console.error('❌ PostgreSQL Pool Error:', err);
  });

  (pgPool as any).on('connect', () => {
    console.log('✅ PostgreSQL Pool Connected');
  });
} catch (_) {
  // pool doesn't support event listeners in this environment
}

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export const app = express();

// ---------- FIXED CORS (MUST BE STATIC, NOT FUNCTION BASED) ----------
app.use(cors({
  origin: [
    "https://tradelive.us",
    "https://www.tradelive.us",
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Necessary for sessions + Cloudflare
app.set("trust proxy", 1);

app.use(express.json({
  verify: (req, _res, buf) => {
    (req as any).rawBody = buf;
  }
}));

app.use(express.urlencoded({ extended: false }));

// -------------- FIXED SESSION CONFIG -----------------

app.use(
  session({
    secret: process.env.SESSION_SECRET || "cryptotrade-session-secret",
    resave: false,
    saveUninitialized: false,

    store: new PostgresqlStore({
      pool: pgPool,
      tableName: 'session',
      createTableIfMissing: true,
    }),

    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7,
      httpOnly: true,

      // REQUIRED for Cloudflare + HTTPS
      secure: true,

      // FIX: SameSite none for cross-site cookie support
      sameSite: "none",

      // FORCE COOKIE DOMAIN (IMPORTANT)
      domain: "tradelive.us",

      path: '/',
    },
  })
);

app.use(express.static('public'));

// ------------------------ LOGGER ------------------------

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

// ------------------------ MAIN ------------------------

export default async function runApp(
  setup: (app: Express, server: Server) => Promise<void>,
) {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    logger.error(`API Error: ${message}`, err);
    res.status(status).json({ message });
  });

  app.get("/api/admin/logs/errors", (req: any, res) => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Unauthorized" });
    }
    const logs = logger.getErrorLogs();
    res.type("text/plain").send(logs);
  });

  app.get("/api/admin/logs/info", (req: any, res) => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Unauthorized" });
    }
    const logs = logger.getInfoLogs();
    res.type("text/plain").send(logs);
  });

  app.delete("/api/admin/logs/clear", (req: any, res) => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Unauthorized" });
    }
    const success = logger.clearLogs();
    res.json({ success, message: success ? "Logs cleared" : "Failed to clear logs" });
  });

  await setup(app, server);

  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
}
