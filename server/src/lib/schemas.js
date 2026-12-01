// Field checks used by more than one route. Messages match the ones the forms show.
import { EMAIL_PATTERN } from "@mm/shared/utils/validation.js";
import { z } from "zod";

const BAD_EMAIL = "Enter a valid email, like you@example.com.";

export const email = z.string().trim().toLowerCase().max(254, BAD_EMAIL).regex(EMAIL_PATTERN, BAD_EMAIL);

export const name = (max) => z.string().trim().min(1, "Enter your name.").max(max, `Keep your name under ${max} characters.`);
