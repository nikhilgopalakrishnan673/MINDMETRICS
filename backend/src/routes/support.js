// Messages from the Support page. Mounted at /api/support.
// They are saved in the SupportMessage table. No email is sent.
import { Router } from "express";
import { prisma } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/security.js";
import { supportSchema } from "../rules/schemas/support.js";

export default function supportRoutes(config) {
  const router = Router();

  // POST /api/support  { topic, name?, email?, subject?, message, screenshotName? }
  router.post("/", limiter(config.supportRateLimit), optionalAuth(config), async (req, res) => {
    const message = supportSchema.parse(req.body);

    await prisma.supportMessage.create({
      data: { ...message, userId: req.userId },
    });
    res.status(201).json({ saved: true });
  });

  return router;
}
