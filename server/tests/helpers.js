import request from "supertest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { prisma } from "../src/db.js";

export { prisma };

// s3: null keeps tests away from any real bucket configured in .env.
export const buildApp = (overrides = {}, deps) => createApp(loadConfig({ authRateLimit: 1000, supportRateLimit: 1000, s3: null, ...overrides }), deps);

export async function resetDatabase() {
  // Everything else cascades from users; support messages only lose their user, so clear them too.
  await prisma.supportMessage.deleteMany();
  await prisma.user.deleteMany();
}

/** A signed-in agent (it keeps cookies between requests). */
export async function signUp(app, email = "trader@example.com") {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send({ name: "Test Trader", email, password: "correct horse battery" });
  if (res.status !== 201) throw new Error(`Register failed: ${JSON.stringify(res.body)}`);
  agent.user = res.body.user;
  return agent;
}

export const trade = (overrides = {}) => ({
  pair: "XAU/USD",
  date: "2026-01-15",
  type: "BUY",
  entryMethod: "OF+LIT",
  riskLevel: "1%",
  result: "PROFIT",
  pnl: 240.5,
  ...overrides,
});
