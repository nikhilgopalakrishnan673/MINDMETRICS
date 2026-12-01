// The one place errors become responses: { error: { message, fields? } }.
import { Prisma } from "@prisma/client";
import multer from "multer";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors.js";

const fieldsFrom = (error) => {
  const fields = {};
  for (const issue of error.issues) fields[issue.path[0] ?? "form"] ??= issue.message;
  return fields;
};

function describe(error) {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") return [413, "Images must be 5 MB or smaller."];
    return [400, "Upload one image at a time."];
  }
  if (error instanceof HttpError) return [error.status, error.message, error.fields];
  if (error instanceof ZodError) {
    const fields = fieldsFrom(error);
    return [400, Object.values(fields)[0] ?? "The request wasn't valid.", fields];
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return [409, "That already exists."];
    if (error.code === "P2025") return [404, "That item no longer exists."];
  }
  if (error.type === "entity.too.large") return [413, "That request is too large."];
  if (error.type === "entity.parse.failed") return [400, "The request wasn't valid JSON."];
  return [500, "Something went wrong on our side. Try again."];
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  const [status, message, fields] = describe(error);
  if (status === 500) console.error(error);
  res.status(status).json({ error: { message, ...(fields && { fields }) } });
}
