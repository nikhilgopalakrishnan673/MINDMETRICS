import { prisma } from "../db.js";
import { HttpError } from "./errors.js";

/** The signed-in person as the client sees them. Never includes the password hash. */
export async function findAccount(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
  if (!user) throw new HttpError(401, "Log in to continue.");
  return { id: user.id, email: user.email, name: user.profile?.name ?? "" };
}
