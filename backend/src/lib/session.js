// How the app remembers who is logged in.
//
// After login the server creates a JWT (a signed note saying "this is user 123")
// and stores it in a cookie. The browser sends the cookie with every request.
//   - httpOnly: scripts on the page cannot read the cookie
//   - sameSite: other websites cannot make the browser use it for changes
//   - secure:   in production it is only sent over HTTPS
// The cookie expires after JWT_DAYS days. Logging out removes it from the browser.
import jwt from "jsonwebtoken";

export const SESSION_COOKIE = "mm_session";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function cookieSettings(config) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    path: "/",
  };
}

/** Logs a user in by setting the session cookie on the response. */
export function startSession(res, config, userId) {
  const token = jwt.sign({}, config.jwtSecret, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: `${config.jwtDays}d`,
  });

  res.cookie(SESSION_COOKIE, token, {
    ...cookieSettings(config),
    maxAge: config.jwtDays * MILLISECONDS_PER_DAY,
  });
}

/** Logs out by removing the cookie. */
export function endSession(res, config) {
  res.clearCookie(SESSION_COOKIE, cookieSettings(config));
}

/** Returns the user id from the request's cookie, or null when it is missing, fake or expired. */
export function readSession(req, config) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return null;

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    return payload.sub;
  } catch {
    return null;
  }
}
