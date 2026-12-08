// The one function that talks to the backend. The login cookie is sent automatically
// by the browser, so no password or token is handled here.

/** An error from the server, with the HTTP status and any per-field messages. */
export class ApiError extends Error {
  constructor(message, status = 0, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// Called when the server says the login has expired, so the app can show "logged out".
let sessionEndedHandler = () => {};

export function onSessionEnded(handler) {
  sessionEndedHandler = handler;
}

/**
 * Sends a request to the backend and returns the JSON answer.
 * @param {string} path    for example "/trades"
 * @param {object} options { method, body }; the body may be an object or FormData (for files)
 */
export async function request(path, { method = "GET", body } = {}) {
  const settings = { method, credentials: "same-origin" };

  if (body instanceof FormData) {
    settings.body = body; // the browser sets the right headers for files
  } else if (body) {
    settings.headers = { "Content-Type": "application/json" };
    settings.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, settings);
  } catch {
    throw new ApiError("Can’t reach the server. Check your connection and try again.");
  }

  // On the /auth routes a 401 just means "wrong password" or "not logged in yet".
  if (response.status === 401 && !path.startsWith("/auth/")) {
    sessionEndedHandler();
  }

  // 204 means "done, nothing to send back".
  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message = data?.error?.message ?? "The server isn’t responding properly. Try again in a moment.";
    throw new ApiError(message, response.status, data?.error?.fields);
  }
  return data;
}
