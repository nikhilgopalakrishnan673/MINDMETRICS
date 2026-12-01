// Aggregates, calculated by the same code the client uses (shared/utils/stats.js).
import { summarize } from "@mm/shared/utils/stats.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { dateRange } from "../lib/dateRange.js";
import { toDbDate } from "../services/trades.js";

const query = z.object({
  pair: z.string().max(12).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});

async function loadStats(userId, rawQuery) {
  const { pair, from, to } = query.parse(rawQuery);
  const rows = await prisma.trade.findMany({
    where: { userId, pair, date: dateRange(from, to, toDbDate) },
    select: { id: true, date: true, pair: true, result: true, pnl: true },
  });
  return summarize(rows.map((r) => ({ ...r, date: r.date.toISOString().slice(0, 10), pnl: Number(r.pnl) })));
}

export default function statsRoutes() {
  const router = Router();

  router.get("/summary", async (req, res) => {
    const { openTrades, days, ...summary } = await loadStats(req.userId, req.query);
    res.json({ summary: { ...summary, openCount: openTrades.length, dayCount: days.length } });
  });

  router.get("/daily", async (req, res) => {
    const { days } = await loadStats(req.userId, req.query);
    res.json({ days: days.map((d) => ({ date: d.date, net: d.net, tradeCount: d.trades.length })) });
  });

  return router;
}
