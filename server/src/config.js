// Every setting comes from the environment (see server/.env.example).
import "dotenv/config";

function required(name, minLength = 1) {
  const value = process.env[name];
  if (!value || value.length < minLength) {
    throw new Error(`${name} must be set${minLength > 1 ? ` and at least ${minLength} characters` : ""}. See server/.env.example.`);
  }
  return value;
}

const number = (name, fallback) => {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(value)) throw new Error(`${name} must be a number.`);
  return value;
};

export function loadConfig(overrides = {}) {
  const isProduction = process.env.NODE_ENV === "production";
  required("DATABASE_URL");
  return {
    isProduction,
    port: number("PORT", 4000),
    jwtSecret: required("JWT_SECRET", 32),
    clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://localhost:4173").split(",").map((s) => s.trim()).filter(Boolean),
    accessTokenMinutes: number("ACCESS_TOKEN_MINUTES", 15),
    refreshTokenDays: number("REFRESH_TOKEN_DAYS", 30),
    trustProxy: number("TRUST_PROXY", 0),
    authRateLimit: number("AUTH_RATE_LIMIT", 10),
    supportRateLimit: number("SUPPORT_RATE_LIMIT", 5),
    ...overrides,
  };
}
