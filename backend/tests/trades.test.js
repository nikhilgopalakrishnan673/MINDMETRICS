// Trades, statistics, custom options, support messages and the old-data import.
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { importData } from "../src/services/importData.js";
import { buildApp, prisma, resetDatabase, signUp, trade } from "./helpers.js";

const app = buildApp();
let me;

beforeEach(async () => {
  await resetDatabase();
  me = await signUp(app);
});
afterAll(() => prisma.$disconnect());

const add = async (overrides, agent = me) => {
  const res = await agent.post("/api/trades").send(trade(overrides));
  expect(res.body.error).toBeUndefined();
  return res.body.trade;
};

describe("create, read, update, delete", () => {
  it("round-trips a trade", async () => {
    const created = await add({ rrRatio: "2.5", positiveConfluences: ["Inducement"] });
    expect(created).toMatchObject({ date: "2026-01-15", pnl: 240.5, rrRatio: 2.5, maxRr: null, positiveConfluences: ["Inducement"] });
    expect(created.userId).toBeUndefined();

    expect((await me.get(`/api/trades/${created.id}`)).body.trade).toEqual(created);

    const updated = await me.patch(`/api/trades/${created.id}`).send({ result: "LOSS", pnl: -80 });
    expect(updated.body.trade).toMatchObject({ result: "LOSS", pnl: -80, rrRatio: 2.5 });

    expect((await me.delete(`/api/trades/${created.id}`)).status).toBe(204);
    expect((await me.get(`/api/trades/${created.id}`)).status).toBe(404);
    expect((await me.get("/api/trades/not-an-id")).status).toBe(404);
  });

  it.each([
    [{ pair: "ABC/DEF" }, "pair"],
    [{ date: "2999-01-01" }, "date"],
    [{ date: "2026-02-31" }, "date"],
    [{ result: "PROFIT", pnl: -5 }, "pnl"],
    [{ result: "LOSS", pnl: 5 }, "pnl"],
    [{ pnl: 1.234 }, "pnl"],
    [{ rrRatio: 101 }, "rrRatio"],
    [{ notes: "x".repeat(2001) }, "notes"],
  ])("rejects %j", async (overrides, field) => {
    const res = await me.post("/api/trades").send(trade(overrides));
    expect(res.status).toBe(400);
    expect(res.body.error.fields[field]).toBeDefined();
  });

  it("saves breakeven as $0 and ignores a client-sent owner", async () => {
    const other = await signUp(app, "other@example.com");
    const created = await add({ result: "BREAKEVEN", pnl: 99, userId: other.user.id });
    expect(created.pnl).toBe(0);
    expect((await other.get("/api/trades")).body.total).toBe(0);
  });

  it("refuses an identical trade", async () => {
    await add();
    expect((await me.post("/api/trades").send(trade())).status).toBe(409);
  });

  it("requires a signed-in user", async () => {
    expect((await request(app).get("/api/trades")).status).toBe(401);
    expect((await request(app).post("/api/trades").send(trade())).status).toBe(401);
  });
});

describe("ownership", () => {
  it("hides one user's data from another", async () => {
    const created = await add();
    const option = (await me.post("/api/options").send({ kind: "entry", value: "Breaker block" })).body.option;
    const other = await signUp(app, "other@example.com");

    expect((await other.get(`/api/trades/${created.id}`)).status).toBe(404);
    expect((await other.patch(`/api/trades/${created.id}`).send({ pnl: 1 })).status).toBe(404);
    expect((await other.delete(`/api/trades/${created.id}`)).status).toBe(404);
    expect((await other.delete(`/api/options/${option.id}`)).status).toBe(404);
    expect((await other.get("/api/trades")).body.trades).toEqual([]);
    expect((await other.get("/api/options")).body.options).toEqual([]);
    expect((await other.get("/api/stats/summary")).body.summary.totalTrades).toBe(0);
    expect((await me.get(`/api/trades/${created.id}`)).body.trade.pnl).toBe(240.5);
  });
});

describe("lists and stats", () => {
  beforeEach(async () => {
    await add({ date: "2026-01-10", pnl: 0.1 });
    await add({ date: "2026-01-10", pnl: 0.2 });
    await add({ date: "2026-01-12", pair: "EUR/USD", result: "LOSS", pnl: -50 });
    await add({ date: "2026-01-14", result: "RUNNING", pnl: 900 });
  });

  it("filters, paginates and sorts newest first", async () => {
    const page = (await me.get("/api/trades?limit=3&page=2")).body;
    expect(page).toMatchObject({ total: 4, totalPages: 2, page: 2 });
    expect(page.trades).toHaveLength(1);

    const filtered = (await me.get("/api/trades?pair=XAU/USD&from=2026-01-11&to=2026-01-31")).body.trades;
    expect(filtered.map((t) => t.date)).toEqual(["2026-01-14"]);
    expect((await me.get("/api/trades?limit=1000")).status).toBe(400);
  });

  it("leaves running trades out of closed figures and sums money exactly", async () => {
    const { summary } = (await me.get("/api/stats/summary")).body;
    expect(summary).toMatchObject({ totalTrades: 4, closedCount: 3, openCount: 1, grossProfit: 0.3, grossLoss: 50, netPnl: -49.7 });

    const { days } = (await me.get("/api/stats/daily")).body;
    expect(days).toEqual([
      { date: "2026-01-12", net: -50, tradeCount: 1 },
      { date: "2026-01-10", net: 0.3, tradeCount: 2 },
    ]);
  });
});

describe("custom options and support", () => {
  it("does not duplicate options that differ only in letter case, or built-ins", async () => {
    await me.post("/api/options").send({ kind: "pos", value: "FVG fill" });
    const again = await me.post("/api/options").send({ kind: "pos", value: "fvg FILL" });
    const builtIn = await me.post("/api/options").send({ kind: "entry", value: "lit" });

    expect(again.body.option.value).toBe("FVG fill");
    expect(builtIn.body.option).toMatchObject({ id: null, value: "LIT" });
    expect((await me.get("/api/options")).body.options).toHaveLength(1);
  });

  it("stores support messages, signed in or not", async () => {
    const message = { topic: "Account", message: "Help" };
    expect((await me.post("/api/support").send(message)).status).toBe(201);
    expect((await request(app).post("/api/support").send(message)).status).toBe(201);
    expect((await request(app).post("/api/support").send({ topic: "Account", message: "  " })).status).toBe(400);
    const saved = await prisma.supportMessage.findMany();
    expect(saved.map((m) => m.userId).filter(Boolean)).toEqual([me.user.id]);
  });
});

describe("localStorage import", () => {
  const stored = {
    id: "t-old-1", date: "2025-03-02", pair: "EUR/USD", type: "SELL", entryMethod: "QM", result: "PROFIT", pnl: 12.34,
    notes: "old", createdAt: "2025-03-02T10:00:00.000Z", updatedAt: "2025-03-02T10:00:00.000Z",
  };
  // Values arrive as strings when copied straight out of localStorage.
  const file = { "tj-trades-v1": JSON.stringify([stored, { id: 5 }]), "tj-custom": { entry: ["Breaker", "LIT"] } };

  it("imports trades and options once, keeping their timestamps", async () => {
    expect(await importData(me.user.id, file)).toMatchObject({ imported: 1, alreadyThere: 0, options: 1 });
    expect(await importData(me.user.id, file)).toMatchObject({ imported: 0, alreadyThere: 1, options: 0 });

    const [saved] = (await me.get("/api/trades")).body.trades;
    expect(saved).toMatchObject({ date: "2025-03-02", pnl: 12.34, createdAt: stored.createdAt, updatedAt: stored.updatedAt });
  });
});
