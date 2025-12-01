import fs from "node:fs";
import path from "node:path";

const LOG_DIR = path.resolve(process.cwd(), "logs");
const ERROR_LOG_FILE = path.resolve(LOG_DIR, "errors.log");
const INFO_LOG_FILE = path.resolve(LOG_DIR, "info.log");

// Ensure logs directory exists
function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function formatLog(level: string, message: string, data?: any): string {
  const timestamp = new Date().toISOString();
  const dataStr = data ? ` | ${JSON.stringify(data)}` : "";
  return `[${timestamp}] [${level}] ${message}${dataStr}`;
}

export const logger = {
  error: (message: string, error?: any) => {
    ensureLogDir();
    const errorMsg = error instanceof Error ? error.stack : String(error || "");
    const logEntry = formatLog("ERROR", message, { error: errorMsg });
    console.error(logEntry);
    try {
      fs.appendFileSync(ERROR_LOG_FILE, logEntry + "\n");
    } catch (e) {
      console.error("Failed to write error log:", e);
    }
  },

  warn: (message: string, data?: any) => {
    const logEntry = formatLog("WARN", message, data);
    console.warn(logEntry);
    ensureLogDir();
    try {
      fs.appendFileSync(INFO_LOG_FILE, logEntry + "\n");
    } catch (e) {
      console.error("Failed to write warn log:", e);
    }
  },

  info: (message: string, data?: any) => {
    const logEntry = formatLog("INFO", message, data);
    console.log(logEntry);
    ensureLogDir();
    try {
      fs.appendFileSync(INFO_LOG_FILE, logEntry + "\n");
    } catch (e) {
      console.error("Failed to write info log:", e);
    }
  },

  // Get error logs
  getErrorLogs: (): string => {
    try {
      if (fs.existsSync(ERROR_LOG_FILE)) {
        return fs.readFileSync(ERROR_LOG_FILE, "utf-8");
      }
      return "No error logs yet";
    } catch (e) {
      return "Failed to read error logs";
    }
  },

  // Get info logs
  getInfoLogs: (): string => {
    try {
      if (fs.existsSync(INFO_LOG_FILE)) {
        return fs.readFileSync(INFO_LOG_FILE, "utf-8");
      }
      return "No info logs yet";
    } catch (e) {
      return "Failed to read info logs";
    }
  },

  // Clear logs
  clearLogs: () => {
    try {
      ensureLogDir();
      if (fs.existsSync(ERROR_LOG_FILE)) {
        fs.unlinkSync(ERROR_LOG_FILE);
      }
      if (fs.existsSync(INFO_LOG_FILE)) {
        fs.unlinkSync(INFO_LOG_FILE);
      }
      return true;
    } catch (e) {
      return false;
    }
  },
};
