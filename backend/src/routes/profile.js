// The logged-in user's name and email. Mounted at /api/profile.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { findAccount } from "../lib/account.js";
import { HttpError } from "../lib/errors.js";
import { emailField, nameField } from "../lib/fields.js";
import { passwordMatches } from "../lib/password.js";
import { limiter } from "../middleware/security.js";

// Every field is optional: send only what you want to change.
const profileBody = z
  .object({
    name: nameField,
    email: emailField,
    currentPassword: z.string().max(200),
  })
  .partial();

/**
 * Changing the login email needs the password, so someone who finds an open session
 * can't take over the account. Throws when the change isn't allowed.
 */
async function checkEmailChange(userId, newEmail, currentPassword) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const correct = await passwordMatches(currentPassword ?? "", user.passwordHash);
  if (!correct) {
    const message = "Enter your current password to change your email.";
    throw new HttpError(403, message, { currentPassword: message });
  }

  const taken = await prisma.user.findUnique({ where: { email: newEmail } });
  if (taken) {
    const message = "An account with this email already exists.";
    throw new HttpError(409, message, { email: message });
  }
}

export default function profileRoutes(config) {
  const router = Router();

  // Only failed attempts count, so ordinary name edits are never limited.
  const passwordLimit = limiter(config.authRateLimit, { skipSuccessfulRequests: true });

  // GET /api/profile
  router.get("/", async (req, res) => {
    res.json({ user: await findAccount(req.userId) });
  });

  // PATCH /api/profile  { name?, email?, currentPassword? }
  router.patch("/", passwordLimit, async (req, res) => {
    const { name, email, currentPassword } = profileBody.parse(req.body);
    const account = await findAccount(req.userId);
    const changes = {};

    if (name) {
      changes.name = name;
    }
    if (email && email !== account.email) {
      await checkEmailChange(req.userId, email, currentPassword);
      changes.email = email;
    }

    await prisma.user.update({ where: { id: req.userId }, data: changes });
    res.json({ user: await findAccount(req.userId) });
  });

  return router;
}
