// Checks for request fields that more than one route uses. Written with Zod:
// each line describes what a value must look like, and the message shown when it doesn't.
import { z } from "zod";
import { EMAIL_PATTERN, MAX_NAME_LENGTH } from "../rules/utils/validation.js";

const BAD_EMAIL = "Enter a valid email, like you@example.com.";

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, BAD_EMAIL)
  .regex(EMAIL_PATTERN, BAD_EMAIL);

export const nameField = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(MAX_NAME_LENGTH, `Keep your name under ${MAX_NAME_LENGTH} characters.`);

/** Optional "YYYY-MM-DD" date, used to filter lists. */
export const dateFilterField = z.iso.date().optional();
