import { rateLimit } from "express-rate-limit";
import { HttpError } from "../lib/errors.js";

/** Cross-site request protection on top of SameSite cookies: browsers send Origin with every write. */
export const checkOrigin = (config) => (req, res, next) => {
  const origin = req.get("origin");
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || !origin) return next();
  const sameHost = origin === `${req.protocol}://${req.get("host")}`;
  if (sameHost || config.clientOrigins.includes(origin)) return next();
  next(new HttpError(403, "Requests from this origin aren't allowed."));
};

export const limiter = (limit, options = {}) =>
  rateLimit({
    windowMs: 15 * 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, next) => next(new HttpError(429, "Too many attempts. Wait a few minutes and try again.")),
    ...options,
  });
