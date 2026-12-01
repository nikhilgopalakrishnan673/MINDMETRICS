// Zod schemas for the forms. The trade rules live in shared/utils/trade.js, which the server runs too.
import { validateTradeForm } from "@mm/shared/utils/trade.js";
import { EMAIL_PATTERN, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "@mm/shared/utils/validation.js";
import { z } from "zod";

/** Checks the whole trade form and turns it into a clean trade record. */
export const tradeSchema = (context) =>
  z.looseObject({}).transform((form, ctx) => {
    const { errors, values } = validateTradeForm(form, context);
    if (values) return values;
    for (const [field, message] of Object.entries(errors)) ctx.addIssue({ code: "custom", path: [field], message });
    return z.NEVER;
  });

const email = z.string().trim().regex(EMAIL_PATTERN, "Enter a valid email, like you@example.com.");
const name = z.string().trim().min(1, "Enter your name.").max(MAX_NAME_LENGTH, `Keep your name under ${MAX_NAME_LENGTH} characters.`);

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

export const registerSchema = z.object({
  name,
  email,
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`),
});

export const profileSchema = z.object({ name, email, currentPassword: z.string().optional() });
