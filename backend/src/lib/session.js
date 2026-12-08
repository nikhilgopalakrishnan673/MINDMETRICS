// Login sessions: a short-lived access JWT plus a rotating refresh token, both in httpOnly cookies.
// Only a hash of each refresh token is stored. Using an old one again revokes the whole login ("family").
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { HttpError } from "./errors.js";

export const ACCESS_COOKIE = "mm_access";
export const REFRESH_COOKIE = "mm_refresh";
const REFRESH_PATH = "/api/auth";
const DAY = 864e5;

const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");

const cookieOptions = (config, path) => ({ httpOnly: true, secure: config.isProduction, sameSite: "lax", path });

export function clearSessionCookies(res, config) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions(config, "/"));
  res.clearCookie(REFRESH_COOKIE, cookieOptions(config, REFRESH_PATH));
}

/** Creates a refresh token row and sets both cookies. */
export async function startSession(res, config, userId, familyId = crypto.randomUUID()) {
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const refreshMs = config.refreshTokenDays * DAY;
  await prisma.refreshToken.create({
    data: { userId, familyId, tokenHash: hash(refreshToken), expiresAt: new Date(Date.now() + refreshMs) },
  });
  const accessToken = jwt.sign({}, config.jwtSecret, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: config.accessTokenMinutes * 60,
  });
  res.cookie(ACCESS_COOKIE, accessToken, { ...cookieOptions(config, "/"), maxAge: config.accessTokenMinutes * 60_000 });
  res.cookie(REFRESH_COOKIE, refreshToken, { ...cookieOptions(config, REFRESH_PATH), maxAge: refreshMs });
}

const revokeFamily = (familyId) =>
  prisma.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } });

const expired = () => new HttpError(401, "Your session has ended. Log in again.");

/** Exchanges a refresh token for a new pair. Each token works once. */
export async function rotateSession(res, config, token) {
  if (!token) throw expired();
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.expiresAt <= new Date()) throw expired();

  // Claim the token in one statement, so two simultaneous requests can't both use it.
  const claimed = await prisma.refreshToken.updateMany({ where: { id: row.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (claimed.count === 0) {
    await revokeFamily(row.familyId);
    throw expired();
  }
  await startSession(res, config, row.userId, row.familyId);
  return row.userId;
}

export async function endSession(token) {
  if (!token) return;
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hash(token) } });
  if (row) await revokeFamily(row.familyId);
}

export function readAccessToken(config, token) {
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] }).sub;
  } catch {
    return null;
  }
}
