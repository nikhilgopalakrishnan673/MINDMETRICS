// Creates one account from SEED_EMAIL, SEED_PASSWORD and SEED_NAME. No trades: the journal starts empty.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const email = process.env.SEED_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_PASSWORD;

try {
  if (!email || !password) {
    console.log("SEED_EMAIL and SEED_PASSWORD are not set, so no account was created.");
  } else if (password.length < 8) {
    throw new Error("SEED_PASSWORD must be at least 8 characters.");
  } else {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: await bcrypt.hash(password, 12),
        profile: { create: { name: process.env.SEED_NAME?.trim() || "Trader" } },
      },
    });
    console.log(`Account ready: ${email}`);
  }
} finally {
  await prisma.$disconnect();
}
