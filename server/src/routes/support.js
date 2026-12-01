// Support messages are stored in the database. No email is sent.
import { supportSchema } from "@mm/shared/schemas/support.js";
import { Router } from "express";
import { prisma } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/security.js";

export default function supportRoutes(config) {
  const router = Router();

  router.post("/", limiter(config.supportRateLimit), optionalAuth(config), async (req, res) => {
    await prisma.supportMessage.create({ data: { ...supportSchema.parse(req.body), userId: req.userId } });
    res.status(201).json({ saved: true });
  });

  return router;
}
