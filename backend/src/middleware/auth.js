// Middleware that finds out who is making the request.
import { HttpError } from "../lib/errors.js";
import { readSession } from "../lib/session.js";

/** Only lets logged-in users through, and sets req.userId. Every query behind it must filter by req.userId. */
export function requireAuth(config) {
  return (req, res, next) => {
    req.userId = readSession(req, config);

    if (!req.userId) {
      return next(new HttpError(401, "Log in to continue."));
    }
    next();
  };
}

/** Sets req.userId when logged in, and lets logged-out requests through too. */
export function optionalAuth(config) {
  return (req, res, next) => {
    req.userId = readSession(req, config);
    next();
  };
}
