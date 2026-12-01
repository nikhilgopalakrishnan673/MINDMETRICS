import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { createTrade, deleteTrade, getTrade, toDbDate, toTrade, tradeBody, updateTrade } from "../services/trades.js";
import { dateRange } from "../lib/dateRange.js";
import { removeFiles } from "../lib/storage.js";
import imageRoutes from "./images.js";

const listQuery = z.object({
  pair: z.string().max(12).optional(),
  type: z.enum(["BUY", "SELL"]).optional(),
  result: z.enum(["PROFIT", "LOSS", "BREAKEVEN", "RUNNING"]).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export default function tradeRoutes(storage) {
  const router = Router();
  router.use("/:id/images", imageRoutes(storage));

  router.get("/", async (req, res) => {
    const { page, limit, pair, type, result, from, to } = listQuery.parse(req.query);
    const where = { userId: req.userId, pair, type, result, date: dateRange(from, to, toDbDate) };
    const [rows, total] = await Promise.all([
      prisma.trade.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.trade.count({ where }),
    ]);
    res.json({ trades: rows.map(toTrade), page, limit, total, totalPages: Math.ceil(total / limit) });
  });

  router.post("/", async (req, res) => {
    const trade = await createTrade(req.userId, tradeBody.parse(req.body));
    res.status(201).json({ trade });
  });

  router.get("/:id", async (req, res) => {
    res.json({ trade: await getTrade(req.userId, req.params.id) });
  });

  router.patch("/:id", async (req, res) => {
    res.json({ trade: await updateTrade(req.userId, req.params.id, tradeBody.parse(req.body)) });
  });

  router.delete("/:id", async (req, res) => {
    await removeFiles(storage, await deleteTrade(req.userId, req.params.id));
    res.status(204).end();
  });

  return router;
}
