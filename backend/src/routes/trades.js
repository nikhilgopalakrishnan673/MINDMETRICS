// The journal itself: list, add, read, change and delete trades. Mounted at /api/trades.
// The database work is in services/trades.js.
import { Router } from "express";
import { z } from "zod";
import { dateFilterField } from "../lib/fields.js";
import { createTrade, deleteTrade, getTrade, listTrades, tradeBody, updateTrade } from "../services/trades.js";
import imageRoutes from "./images.js";

// What may appear after the "?" when listing trades.
const listQuery = z.object({
  pair: z.string().max(12).optional(),
  type: z.enum(["BUY", "SELL"]).optional(),
  result: z.enum(["PROFIT", "LOSS", "BREAKEVEN", "RUNNING"]).optional(),
  from: dateFilterField,
  to: dateFilterField,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export default function tradeRoutes() {
  const router = Router();

  // Photos live under a trade: /api/trades/:id/images
  router.use("/:id/images", imageRoutes());

  // GET /api/trades?pair=&type=&result=&from=&to=&page=&limit=
  router.get("/", async (req, res) => {
    const filters = listQuery.parse(req.query);
    res.json(await listTrades(req.userId, filters));
  });

  // POST /api/trades
  router.post("/", async (req, res) => {
    const input = tradeBody.parse(req.body);
    const trade = await createTrade(req.userId, input);
    res.status(201).json({ trade });
  });

  // GET /api/trades/:id
  router.get("/:id", async (req, res) => {
    const trade = await getTrade(req.userId, req.params.id);
    res.json({ trade });
  });

  // PATCH /api/trades/:id  (send only the fields that change)
  router.patch("/:id", async (req, res) => {
    const changes = tradeBody.parse(req.body);
    const trade = await updateTrade(req.userId, req.params.id, changes);
    res.json({ trade });
  });

  // DELETE /api/trades/:id  (its photos are deleted with it)
  router.delete("/:id", async (req, res) => {
    await deleteTrade(req.userId, req.params.id);
    res.status(204).end();
  });

  return router;
}
