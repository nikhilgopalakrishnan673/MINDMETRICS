import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp, prisma, resetDatabase, signUp } from "./helpers.js";

const app = buildApp();
const credentials = { email: "trader@example.com", password: "correct horse battery" };
const cookiesOf = (res) => res.headers["set-cookie"] ?? [];
const cookie = (res, name) => cookiesOf(res).find((c) => c.startsWith(`${name}=`));
const pair = (res, name) => cookie(res, name).split(";")[0];

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("register and login", () => {
  it("creates an account, sets httpOnly cookies and stores a bcrypt hash", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Sam", ...credentials, email: "Trader@Example.com" });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Sam", email: "trader@example.com" });
    expect(res.body.user.passwordHash).toBeUndefined();
    for (const name of ["mm_access", "mm_refresh"]) {
      expect(cookie(res, name)).toMatch(/HttpOnly/);
      expect(cookie(res, name)).toMatch(/SameSite=Lax/);
    }
    const stored = await prisma.user.findUnique({ where: { email: "trader@example.com" } });
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it("rejects a duplicate email, a short password and a bad email", async () => {
    await signUp(app);
    const duplicate = await request(app).post("/api/auth/register").send({ name: "Sam", ...credentials });
    const short = await request(app).post("/api/auth/register").send({ name: "Sam", email: "a@b.co", password: "short" });
    const bad = await request(app).post("/api/auth/register").send({ name: "Sam", email: "nope", password: "long enough" });

    expect(duplicate.status).toBe(409);
    expect(short.status).toBe(400);
    expect(short.body.error.fields.password).toBeDefined();
    expect(bad.body.error.fields.email).toBeDefined();
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await signUp(app);
    const wrong = await request(app).post("/api/auth/login").send({ ...credentials, password: "not the password" });
    const unknown = await request(app).post("/api/auth/login").send({ ...credentials, email: "other@example.com" });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("returns the account from /me only when signed in", async () => {
    const agent = await signUp(app);
    expect((await agent.get("/api/auth/me")).body.user.email).toBe("trader@example.com");
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set("Cookie", "mm_access=forged")).status).toBe(401);
  });
});

describe("sessions", () => {
  const register = () => request(app).post("/api/auth/register").send({ name: "Sam", ...credentials });
  const refresh = (token) => request(app).post("/api/auth/refresh").set("Cookie", token);

  it("rotates the refresh token, and reusing an old one ends the whole session", async () => {
    const first = pair(await register(), "mm_refresh");
    const rotated = await refresh(first);
    expect(rotated.status).toBe(200);
    const second = pair(rotated, "mm_refresh");
    expect(second).not.toBe(first);

    expect((await refresh(first)).status).toBe(401);
    expect((await refresh(second)).status).toBe(401);
  });

  it("logout revokes the refresh token", async () => {
    const token = pair(await register(), "mm_refresh");
    expect((await request(app).post("/api/auth/logout").set("Cookie", token)).status).toBe(204);
    expect((await refresh(token)).status).toBe(401);
  });

  it("refuses writes sent from another website", async () => {
    const res = await request(app).post("/api/auth/login").set("Origin", "https://evil.example").send(credentials);
    expect(res.status).toBe(403);
  });

  it("limits repeated failed logins", async () => {
    const limited = buildApp({ authRateLimit: 3 });
    const attempt = () => request(limited).post("/api/auth/login").send({ ...credentials, password: "wrong password" });
    for (let i = 0; i < 3; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});

describe("profile", () => {
  it("needs the current password to change the email, not the name", async () => {
    const agent = await signUp(app);
    expect((await agent.patch("/api/profile").send({ name: "New Name" })).body.user.name).toBe("New Name");
    expect((await agent.patch("/api/profile").send({ email: "new@example.com" })).status).toBe(403);
    const ok = await agent.patch("/api/profile").send({ email: "new@example.com", currentPassword: credentials.password });
    expect(ok.body.user.email).toBe("new@example.com");
  });
});
