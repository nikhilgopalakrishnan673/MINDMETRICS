import { MAX_NAME_LENGTH } from "@mm/shared/utils/validation.js";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { findAccount } from "../lib/account.js";
import { HttpError } from "../lib/errors.js";
import { email, name } from "../lib/schemas.js";
import { limiter } from "../middleware/security.js";

const body = z.object({ name: name(MAX_NAME_LENGTH), email, currentPassword: z.string().max(200) }).partial();

export default function profileRoutes(config) {
  const router = Router();
  // Only wrong-password attempts count, so ordinary name edits are never limited.
  const passwordLimit = limiter(config.authRateLimit, { skipSuccessfulRequests: true });

  router.get("/", async (req, res) => {
    res.json({ user: await findAccount(req.userId) });
  });

  router.patch("/", passwordLimit, async (req, res) => {
    const input = body.parse(req.body);
    const account = await findAccount(req.userId);
    const data = {};

    // Changing the login email needs the password, so an unattended session can't take over the account.
    if (input.email && input.email !== account.email) {
      const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
      if (!(await bcrypt.compare(input.currentPassword ?? "", passwordHash))) {
        const message = "Enter your current password to change your email.";
        throw new HttpError(403, message, { currentPassword: message });
      }
      if (await prisma.user.findUnique({ where: { email: input.email } })) {
        const message = "An account with this email already exists.";
        throw new HttpError(409, message, { email: message });
      }
      data.email = input.email;
    }
    if (input.name) data.profile = { upsert: { create: { name: input.name }, update: { name: input.name } } };

    await prisma.user.update({ where: { id: req.userId }, data });
    res.json({ user: await findAccount(req.userId) });
  });

  return router;
}
