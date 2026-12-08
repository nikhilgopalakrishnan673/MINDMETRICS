// What a support message must look like. The frontend form has matching checks in utils/validateForms.js.
import { z } from "zod";
import { EMAIL_PATTERN, MAX_NAME_LENGTH, SUPPORT_TOPICS } from "../rules/utils/validation.js";

export const supportSchema = z.object({
  topic: z.enum(SUPPORT_TOPICS),
  name: z.string().trim().max(MAX_NAME_LENGTH, `Keep your name under ${MAX_NAME_LENGTH} characters.`).default(""),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((v) => v === "" || EMAIL_PATTERN.test(v), "Enter a valid email, like you@example.com.")
    .default(""),
  subject: z.string().trim().max(150, "Keep the subject under 150 characters.").default(""),
  message: z.string().trim().min(1, "Write a message so we know what happened.").max(5000, "Keep the message under 5000 characters."),
  screenshotName: z.string().max(255).nullable().default(null),
});
