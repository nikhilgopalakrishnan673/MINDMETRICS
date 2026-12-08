// Protection against requests from other websites, and against too many attempts.
import { rateLimit } from "express-rate-limit";
import { HttpError } from "../lib/errors.js";

const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];

/**
 * Browsers add an "Origin" header saying which website sent a request.
 * Changes (POST, PATCH, DELETE) are only accepted from this app.
 * Tools such as Postman send no Origin, so they are allowed.
 */
export function checkOrigin(config) {
  return (req, res, next) => {
    const origin = req.get("origin");

    if (READ_ONLY_METHODS.includes(req.method) || !origin) {
      return next();
    }

    const isThisServer = origin === `${req.protocol}://${req.get("host")}`;
    const isAllowed = config.clientOrigins.includes(origin);
    if (isThisServer || isAllowed) {
      return next();
    }

    next(new HttpError(403, "Requests from this origin aren't allowed."));
  };
}

/** Allows `limit` requests per 15 minutes from one IP address. */
export function limiter(limit, options = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new HttpError(429, "Too many attempts. Wait a few minutes and try again."));
    },
    ...options,
  });
}
