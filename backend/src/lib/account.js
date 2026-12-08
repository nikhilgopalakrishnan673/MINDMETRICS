// The logged-in user's details, as sent to the frontend.
import { prisma } from "../db.js";
import { HttpError } from "./errors.js";

export async function findAccount(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    // Only these columns are read, so the password hash can never be sent by accident.
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    throw new HttpError(401, "Log in to continue.");
  }
  return user;
}
