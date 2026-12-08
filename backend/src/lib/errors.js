// Errors that are safe to show to the person using the app.
// Throw one anywhere in a route and middleware/errorHandler.js sends the response.

export class HttpError extends Error {
  /**
   * @param {number} status  HTTP status code, for example 400 or 404
   * @param {string} message what to tell the user
   * @param {object} [fields] messages for single form fields, for example { email: "..." }
   */
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** A 404 error, for example notFound("That trade"). */
export function notFound(what = "That item") {
  return new HttpError(404, `${what} no longer exists.`);
}
