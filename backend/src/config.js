// Reads every setting from backend/.env (see backend/.env.example) and checks it,
// so a missing or wrong setting stops the server at start-up with a clear message.
import "dotenv/config";

/** Returns a setting that must be present, optionally with a minimum length. */
function requiredText(name, minLength = 1) {
  const value = process.env[name];

  if (!value || value.length < minLength) {
    throw new Error(`${name} must be set (at least ${minLength} characters). See backend/.env.example.`);
  }
  return value;
}

/** Returns a numeric setting, or the fallback when it isn't set. */
function numberSetting(name, fallback) {
  const value = Number(process.env[name] || fallback);

  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be a number. See backend/.env.example.`);
  }
  return value;
}

/** The websites allowed to call this API, written in .env as a comma-separated list. */
function allowedOrigins() {
  const text = process.env.CLIENT_ORIGIN || "http://localhost:5173,http://localhost:4173";
  const origins = text.split(",").map((origin) => origin.trim());
  return origins.filter((origin) => origin !== "");
}

/** All settings in one object. Tests pass `overrides` to change single values. */
export function loadConfig(overrides = {}) {
  // Prisma reads DATABASE_URL itself; this only checks that it exists.
  requiredText("DATABASE_URL");

  return {
    isProduction: process.env.NODE_ENV === "production",
    port: numberSetting("PORT", 4000),
    jwtSecret: requiredText("JWT_SECRET", 32),
    jwtDays: numberSetting("JWT_DAYS", 7),
    clientOrigins: allowedOrigins(),
    trustProxy: numberSetting("TRUST_PROXY", 0),
    authRateLimit: numberSetting("AUTH_RATE_LIMIT", 10),
    supportRateLimit: numberSetting("SUPPORT_RATE_LIMIT", 5),
    ...overrides,
  };
}
