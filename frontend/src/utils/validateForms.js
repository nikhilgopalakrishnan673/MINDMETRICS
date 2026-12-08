// Checks for the account and support forms. Each function returns an object with one message
// per wrong field, for example { email: "..." }. An empty object means everything is fine.
// The backend checks everything again; these only give quick feedback.
// (The trade form uses rules/utils/trade.js.)
import { EMAIL_PATTERN, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "../rules/utils/validation.js";

const BAD_EMAIL = "Enter a valid email, like you@example.com.";

/** @param {"login" | "register" | "profile"} view which form is being checked */
export function validateAccount(view, values) {
  const errors = {};

  if (view !== "login") {
    const name = values.name.trim();
    if (!name) errors.name = "Enter your name.";
    else if (name.length > MAX_NAME_LENGTH) errors.name = `Keep your name under ${MAX_NAME_LENGTH} characters.`;
  }

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = BAD_EMAIL;
  }

  if (view === "login" && !values.password) {
    errors.password = "Enter your password.";
  }
  if (view === "register" && values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return errors;
}

export function validateSupport(values) {
  const errors = {};
  const email = values.email.trim();
  const message = values.message.trim();

  if (values.name.trim().length > MAX_NAME_LENGTH) {
    errors.name = `Keep your name under ${MAX_NAME_LENGTH} characters.`;
  }
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = BAD_EMAIL;
  }
  if (values.subject.trim().length > 150) {
    errors.subject = "Keep the subject under 150 characters.";
  }
  if (!message) {
    errors.message = "Write a message so we know what happened.";
  } else if (message.length > 5000) {
    errors.message = "Keep the message under 5000 characters.";
  }

  return errors;
}
