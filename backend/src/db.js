// The one database connection. Every file that reads or writes data imports `prisma` from here.
//
// Prisma turns the models in prisma/schema.prisma into functions, for example:
//   prisma.trade.findMany(...)   read several trades
//   prisma.trade.findFirst(...)  read one trade
//   prisma.trade.create(...)     add a trade
//   prisma.trade.update(...)     change a trade
//   prisma.trade.delete(...)     remove a trade
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
