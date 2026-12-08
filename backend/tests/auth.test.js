// Registering, logging in and out, and changing the profile.
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp, prisma, resetDatabase, signUp } from "./helpers.js";

const app = buildApp();
const credentials = { email: "trader@example.com", password: "correct horse battery" };

/** The session cookie line from a response, or undefined. */
function sessionCookie(res) {
  const cookies = res.headers["set-cookie"] ?? [];
  return cookies.find((cookie) => cookie.startsWith("mm_session="));
}

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("register and login", () => {
  it("creates an account, sets an httpOnly cookie and stores a bcrypt hash", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Sam", ...credentials, email: "Trader@Example.com" });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: expect.any(String), name: "Sam", email: "trader@example.com" });
    expect(sessionCookie(res)).toMatch(/HttpOnly/);
    expect(sessionCookie(res)).toMatch(/SameSite=Lax/);
    expect(sessionCookie(res)).toMatch(/Max-Age=604800/); // 7 days

    const stored = await prisma.user.findUnique({ where: { email: "trader@example.com" } });
    expect(stored.passwordHash).toMatch(/^\$2b\$12\$/);
    expect(stored.passwordHash).not.toContain(credentials.password);
  });

  it("rejects a duplicate email, a short password and a bad email", async () => {
    await signUp(app);
    const register = (body) => request(app).post("/api/auth/register").send(body);

    const duplicate = await register({ name: "Sam", ...credentials });
    const short = await register({ name: "Sam", email: "a@b.co", password: "short" });
    const bad = await register({ name: "Sam", email: "nope", password: "long enough" });

    expect(duplicate.status).toBe(409);
    expect(short.status).toBe(400);
    expect(short.body.error.fields.password).toBeDefined();
    expect(bad.body.error.fields.email).toBeDefined();
  });

  it("logs in, and gives the same answer for a wrong password and an unknown email", async () => {
    await signUp(app);
    const login = (body) => request(app).post("/api/auth/login").send(body);

    const right = await login(credentials);
    const wrong = await login({ ...credentials, password: "not the password" });
    const unknown = await login({ ...credentials, email: "other@example.com" });

    expect(right.status).toBe(200);
    expect(sessionCookie(right)).toBeDefined();
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });
});

describe("sessions", () => {
  it("returns the account only for a valid cookie", async () => {
    const agent = await signUp(app);
    const me = (cookie) => request(app).get("/api/auth/me").set("Cookie", cookie);
    const expired = jwt.sign({ exp: 1 }, process.env.JWT_SECRET, { subject: agent.user.id });

    expect((await agent.get("/api/auth/me")).body.user.email).toBe("trader@example.com");
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await me("mm_session=forged")).status).toBe(401);
    expect((await me(`mm_session=${expired}`)).status).toBe(401);
  });

  it("logout removes the cookie", async () => {
    const agent = await signUp(app);
    expect((await agent.post("/api/auth/logout")).status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("refuses changes sent from another website", async () => {
    const res = await request(app).post("/api/auth/login").set("Origin", "https://evil.example").send(credentials);
    expect(res.status).toBe(403);
  });

  it("limits repeated failed logins", async () => {
    const limited = buildApp({ authRateLimit: 3 });
    const attempt = () => request(limited).post("/api/auth/login").send({ ...credentials, password: "wrong password" });

    for (let i = 0; i < 3; i++) {
      expect((await attempt()).status).toBe(401);
    }
    expect((await attempt()).status).toBe(429);
  });
});

describe("profile", () => {
  it("needs the current password to change the email, not the name", async () => {
    const agent = await signUp(app);

    const renamed = await agent.patch("/api/profile").send({ name: "New Name" });
    expect(renamed.body.user.name).toBe("New Name");

    const refused = await agent.patch("/api/profile").send({ email: "new@example.com" });
    expect(refused.status).toBe(403);

    const changed = await agent
      .patch("/api/profile")
      .send({ email: "new@example.com", currentPassword: credentials.password });
    expect(changed.body.user.email).toBe("new@example.com");
  });
});
