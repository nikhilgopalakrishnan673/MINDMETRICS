// Accounts: register, log in, log out, and "who am I".
// Mounted at /api/auth.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { findAccount } from "../lib/account.js";
import { HttpError } from "../lib/errors.js";
import { emailField, nameField } from "../lib/fields.js";
import { hashPassword, passwordMatches } from "../lib/password.js";
import { endSession, startSession } from "../lib/session.js";
import { requireAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/security.js";
import { MIN_PASSWORD_LENGTH } from "../rules/utils/validation.js";

const newPasswordField = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  .refine((value) => Buffer.byteLength(value) <= 72, "Use a shorter password (72 bytes at most).");

const registerBody = z.object({
  name: nameField,
  email: emailField,
  password: newPasswordField,
});

const loginBody = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password.").max(200),
});

export default function authRoutes(config) {
  const router = Router();

  // Limit how often one address can try. Successful logins don't count.
  const loginLimit = limiter(config.authRateLimit, { skipSuccessfulRequests: true });
  const registerLimit = limiter(config.authRateLimit);

  // POST /api/auth/register  { name, email, password }
  router.post("/register", registerLimit, async (req, res) => {
    const { name, email, password } = registerBody.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      const message = "An account with this email already exists.";
      throw new HttpError(409, message, { email: message });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
    });

    startSession(res, config, user.id);
    res.status(201).json({ user: await findAccount(user.id) });
  });

  // POST /api/auth/login  { email, password }
  router.post("/login", loginLimit, async (req, res) => {
    const { email, password } = loginBody.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    const correct = await passwordMatches(password, user?.passwordHash);
    if (!correct) {
      // The same message for a wrong email and a wrong password, so accounts can't be guessed.
      throw new HttpError(401, "Wrong email or password.");
    }

    startSession(res, config, user.id);
    res.json({ user: await findAccount(user.id) });
  });

  // POST /api/auth/logout
  router.post("/logout", (req, res) => {
    endSession(res, config);
    res.status(204).end();
  });

  // GET /api/auth/me  → the logged-in user
  router.get("/me", requireAuth(config), async (req, res) => {
    res.json({ user: await findAccount(req.userId) });
  });

  return router;
}
