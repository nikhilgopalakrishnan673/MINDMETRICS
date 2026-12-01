// Support messages are stored in the database. No email is sent.
import { EMAIL_PATTERN, MAX_NAME_LENGTH, SUPPORT_TOPICS } from "@mm/shared/utils/validation.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/security.js";

const body = z.object({
  topic: z.enum(SUPPORT_TOPICS),
  name: z.string().trim().max(MAX_NAME_LENGTH, "Keep your name under 60 characters.").default(""),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((v) => v === "" || EMAIL_PATTERN.test(v), "Enter a valid email, like you@example.com.")
    .default(""),
  subject: z.string().trim().max(150, "Keep the subject under 150 characters.").default(""),
  message: z.string().trim().min(1, "Write a message so we know what happened.").max(5000, "Keep the message under 5000 characters."),
  screenshotName: z.string().max(255).nullable().default(null),
});

export default function supportRoutes(config) {
  const router = Router();

  router.post("/", limiter(config.supportRateLimit), optionalAuth(config), async (req, res) => {
    await prisma.supportMessage.create({ data: { ...body.parse(req.body), userId: req.userId } });
    res.status(201).json({ saved: true });
  });

  return router;
}
