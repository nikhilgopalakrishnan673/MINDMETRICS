import { MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "@mm/shared/utils/validation.js";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { REFRESH_COOKIE, clearSessionCookies, endSession, rotateSession, startSession } from "../lib/session.js";
import { email, name } from "../lib/schemas.js";
import { findAccount } from "../lib/account.js";
import { requireAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/security.js";

const SALT_ROUNDS = 12;
// Compared against when the email is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  // bcrypt ignores everything past 72 bytes.
  .refine((value) => Buffer.byteLength(value) <= 72, "Use a shorter password (72 bytes at most).");

const registerBody = z.object({ name: name(MAX_NAME_LENGTH), email, password });
const loginBody = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

export default function authRoutes(config) {
  const router = Router();
  const credentialsLimit = limiter(config.authRateLimit, { skipSuccessfulRequests: true });
  const registerLimit = limiter(config.authRateLimit);
  const refreshLimit = limiter(config.authRateLimit * 12);

  router.post("/register", registerLimit, async (req, res) => {
    const body = registerBody.parse(req.body);
    const taken = await prisma.user.findUnique({ where: { email: body.email } });
    if (taken) throw new HttpError(409, "An account with this email already exists.", { email: "An account with this email already exists." });

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash: await bcrypt.hash(body.password, SALT_ROUNDS),
        profile: { create: { name: body.name } },
      },
    });
    await startSession(res, config, user.id);
    res.status(201).json({ user: await findAccount(user.id) });
  });

  router.post("/login", credentialsLimit, async (req, res) => {
    const body = loginBody.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    const matches = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !matches) throw new HttpError(401, "Wrong email or password.");

    await prisma.refreshToken.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
    await startSession(res, config, user.id);
    res.json({ user: await findAccount(user.id) });
  });

  router.post("/refresh", refreshLimit, async (req, res) => {
    try {
      const userId = await rotateSession(res, config, req.cookies[REFRESH_COOKIE]);
      res.json({ user: await findAccount(userId) });
    } catch (error) {
      if (error.status === 401) clearSessionCookies(res, config);
      throw error;
    }
  });

  router.post("/logout", async (req, res) => {
    await endSession(req.cookies[REFRESH_COOKIE]);
    clearSessionCookies(res, config);
    res.status(204).end();
  });

  router.get("/me", requireAuth(config), async (req, res) => {
    res.json({ user: await findAccount(req.userId) });
  });

  return router;
}
