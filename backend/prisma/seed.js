// Creates one account from SEED_EMAIL, SEED_PASSWORD and SEED_NAME in .env.
// It adds no trades: the journal starts empty. Run with `npm run db:seed`.
import "dotenv/config";
import { prisma } from "../src/db.js";
import { hashPassword } from "../src/lib/password.js";
import { MIN_PASSWORD_LENGTH } from "../src/rules/utils/validation.js";

const email = process.env.SEED_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_PASSWORD;
const name = process.env.SEED_NAME?.trim() || "Trader";

try {
  if (!email || !password) {
    console.log("SEED_EMAIL and SEED_PASSWORD are not set, so no account was created.");
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  } else {
    const passwordHash = await hashPassword(password);

    // Creates the account, or leaves an existing one unchanged.
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name, passwordHash },
    });
    console.log(`Account ready: ${email}`);
  }
} finally {
  await prisma.$disconnect();
}
