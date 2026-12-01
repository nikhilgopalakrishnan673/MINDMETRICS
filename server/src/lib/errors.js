/** An error whose message is safe to show to the person using the app. */
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const notFound = (what = "That item") => new HttpError(404, `${what} no longer exists.`);
