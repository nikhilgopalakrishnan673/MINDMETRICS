// Password hashing with bcrypt. A hash is a one-way scramble: the password can be
// checked against it, but it cannot be turned back into the password.
import bcrypt from "bcrypt";

// Higher is slower to guess and slower to check. 12 is a common choice.
const SALT_ROUNDS = 12;

// Checked against when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

/** Turns a password into the hash that gets saved. */
export function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/** True when the password matches the saved hash. `hash` may be missing (unknown user). */
export async function passwordMatches(password, hash) {
  const matches = await bcrypt.compare(password, hash || DUMMY_HASH);
  return Boolean(hash) && matches;
}
