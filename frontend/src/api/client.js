// The only code that talks to the server. Cookies carry the session, so no token is ever handled here.
export class ApiError extends Error {
  constructor(message, status = 0, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let sessionEndedHandler = () => {};
/** Called when the session can't be refreshed, so the app can return to the signed-out state. */
export const onSessionEnded = (handler) => {
  sessionEndedHandler = handler;
};

async function send(path, { method = "GET", body } = {}) {
  const isForm = body instanceof FormData;
  try {
    return await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new ApiError("Can’t reach the server. Check your connection and try again.");
  }
}

// A refresh token works only once, so refreshes are shared within a tab and queued across tabs.
let refreshing = null;
function refreshSession() {
  const run = async () => (await send("/auth/refresh", { method: "POST" })).ok;
  refreshing ??= (navigator.locks ? navigator.locks.request("mm-refresh", run) : run()).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

export async function request(path, options) {
  let response = await send(path, options);
  if (response.status === 401 && !NO_REFRESH.includes(path)) {
    if (await refreshSession()) response = await send(path, options);
    if (response.status === 401) sessionEndedHandler();
  }
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message = data?.error?.message ?? "The server isn’t responding properly. Try again in a moment.";
    throw new ApiError(message, response.status, data?.error?.fields);
  }
  return data;
}
