// Shared set-up for the tests.
import request from "supertest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { prisma } from "../src/db.js";

export { prisma };

/** The app with high rate limits, so tests aren't blocked. */
export function buildApp(overrides = {}) {
  const config = loadConfig({ authRateLimit: 1000, supportRateLimit: 1000, ...overrides });
  return createApp(config);
}

export async function resetDatabase() {
  // Deleting users also deletes their trades, photos and options.
  // Support messages only lose their link to the user, so they are cleared separately.
  await prisma.supportMessage.deleteMany();
  await prisma.user.deleteMany();
}

/** A logged-in "agent": it remembers the cookie between requests, like a browser. */
export async function signUp(app, email = "trader@example.com") {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/register")
    .send({ name: "Test Trader", email, password: "correct horse battery" });

  if (res.status !== 201) {
    throw new Error(`Register failed: ${JSON.stringify(res.body)}`);
  }
  agent.user = res.body.user;
  return agent;
}

/** A valid trade, with any field replaced. */
export function trade(overrides = {}) {
  return {
    pair: "XAU/USD",
    date: "2026-01-15",
    type: "BUY",
    entryMethod: "OF+LIT",
    riskLevel: "1%",
    result: "PROFIT",
    pnl: 240.5,
    ...overrides,
  };
}
