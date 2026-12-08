// Totals and daily results. Mounted at /api/stats.
// The calculations are in rules/utils/stats.js, the same code the frontend uses.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { dateRange, toDateText } from "../lib/dates.js";
import { dateFilterField } from "../lib/fields.js";
import { summarize } from "../rules/utils/stats.js";

const statsQuery = z.object({
  pair: z.string().max(12).optional(),
  from: dateFilterField,
  to: dateFilterField,
});

/** Loads the matching trades and calculates the statistics. */
async function loadStats(userId, query) {
  const { pair, from, to } = statsQuery.parse(query);

  const rows = await prisma.trade.findMany({
    where: { userId, pair, date: dateRange(from, to) },
    select: { id: true, date: true, pair: true, result: true, pnl: true },
  });

  const trades = rows.map((row) => ({
    ...row,
    date: toDateText(row.date),
    pnl: Number(row.pnl),
  }));
  return summarize(trades);
}

export default function statsRoutes() {
  const router = Router();

  // GET /api/stats/summary?pair=&from=&to=
  router.get("/summary", async (req, res) => {
    const { openTrades, days, ...totals } = await loadStats(req.userId, req.query);
    res.json({
      summary: { ...totals, openCount: openTrades.length, dayCount: days.length },
    });
  });

  // GET /api/stats/daily?pair=&from=&to=
  router.get("/daily", async (req, res) => {
    const { days } = await loadStats(req.userId, req.query);
    res.json({
      days: days.map((day) => ({ date: day.date, net: day.net, tradeCount: day.trades.length })),
    });
  });

  return router;
}
