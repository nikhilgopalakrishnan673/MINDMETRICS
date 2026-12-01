import { HttpError } from "../lib/errors.js";
import { ACCESS_COOKIE, readAccessToken } from "../lib/session.js";

/** Sets req.userId. Every query behind this must filter by it. */
export const requireAuth = (config) => (req, res, next) => {
  req.userId = readAccessToken(config, req.cookies[ACCESS_COOKIE]);
  if (!req.userId) return next(new HttpError(401, "Log in to continue."));
  next();
};

/** Sets req.userId when signed in, and lets signed-out requests through. */
export const optionalAuth = (config) => (req, res, next) => {
  req.userId = readAccessToken(config, req.cookies[ACCESS_COOKIE]);
  next();
};
