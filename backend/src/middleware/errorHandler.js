// The one place where errors become responses. Every error is sent as:
//   { "error": { "message": "...", "fields": { "email": "..." } } }
// ("fields" is only there when a single form field is wrong.)
import { Prisma } from "@prisma/client";
import multer from "multer";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors.js";

/** Zod lists every problem; keep the first message for each field. */
function fieldMessages(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const field = issue.path[0] ?? "form";
    fields[field] ??= issue.message;
  }
  return fields;
}

/** Decides the status code and message for any kind of error. */
function describe(error) {
  // Our own errors
  if (error instanceof HttpError) {
    return { status: error.status, message: error.message, fields: error.fields };
  }

  // A request that failed its Zod check
  if (error instanceof ZodError) {
    const fields = fieldMessages(error);
    const message = Object.values(fields)[0] ?? "The request wasn't valid.";
    return { status: 400, message, fields };
  }

  // File upload problems
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return { status: 413, message: "Images must be 5 MB or smaller." };
    }
    return { status: 400, message: "Upload one image at a time." };
  }

  // Database problems
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { status: 409, message: "That already exists." };
    if (error.code === "P2025") return { status: 404, message: "That item no longer exists." };
  }

  // Bad request bodies
  if (error.type === "entity.too.large") return { status: 413, message: "That request is too large." };
  if (error.type === "entity.parse.failed") return { status: 400, message: "The request wasn't valid JSON." };

  // Anything else is a bug; don't show its details to the user.
  return { status: 500, message: "Something went wrong on our side. Try again." };
}

// Express recognises an error handler by its four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  const { status, message, fields } = describe(error);

  if (status === 500) {
    console.error(error);
  }

  const body = { error: { message } };
  if (fields) {
    body.error.fields = fields;
  }
  res.status(status).json(body);
}
