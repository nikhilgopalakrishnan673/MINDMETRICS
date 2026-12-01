import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp, prisma, resetDatabase, signUp, trade } from "./helpers.js";

const files = new Map();
const storage = {
  origins: ["https://files.example"],
  put: async (key, body, contentType) => files.set(key, { body, contentType }),
  remove: async (key) => files.delete(key),
  url: async (key) => `https://files.example/${key}`,
};
const app = buildApp({}, { storage });
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

let me;
let tradeId;
const upload = (buffer = PNG, name = "chart.png", agent = me) =>
  agent.post(`/api/trades/${tradeId}/images`).attach("image", buffer, name);

beforeEach(async () => {
  files.clear();
  await resetDatabase();
  me = await signUp(app);
  tradeId = (await me.post("/api/trades").send(trade())).body.trade.id;
});
afterAll(() => prisma.$disconnect());

describe("trade photos", () => {
  it("stores the file in storage and only its key in the database", async () => {
    const res = await upload();
    expect(res.status).toBe(201);

    const [row] = await prisma.tradeImage.findMany();
    expect(row).toMatchObject({ mimeType: "image/png", sizeBytes: PNG.length, originalName: "chart.png" });
    expect(row.key).toMatch(new RegExp(`^users/${me.user.id}/trades/${tradeId}/.+\\.png$`));
    expect(files.has(row.key)).toBe(true);
    expect(res.body.image.url).toBe(`https://files.example/${row.key}`);
    expect((await me.get(`/api/trades/${tradeId}/images`)).body.images).toHaveLength(1);
  });

  it("judges the type by content, not by name, and enforces 5 MB", async () => {
    const fake = await upload(Buffer.from("<svg onload=alert(1)>"), "innocent.png");
    const big = await upload(Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]));
    expect(fake.status).toBe(415);
    expect(big.status).toBe(413);
    expect(files.size).toBe(0);
  });

  it("limits the number of photos per trade", async () => {
    for (let i = 0; i < 6; i++) expect((await upload()).status).toBe(201);
    expect((await upload()).status).toBe(409);
  });

  it("is closed to other users", async () => {
    const { id } = (await upload()).body.image;
    const other = await signUp(app, "other@example.com");

    expect((await upload(PNG, "x.png", other)).status).toBe(404);
    expect((await other.get(`/api/trades/${tradeId}/images`)).status).toBe(404);
    expect((await other.delete(`/api/trades/${tradeId}/images/${id}`)).status).toBe(404);
    expect(files.size).toBe(1);
  });

  it("deletes the file with the photo, and all files with the trade", async () => {
    const { id } = (await upload()).body.image;
    await upload();
    await upload();

    expect((await me.delete(`/api/trades/${tradeId}/images/${id}`)).status).toBe(204);
    expect(files.size).toBe(2);
    expect((await me.delete(`/api/trades/${tradeId}`)).status).toBe(204);
    expect(files.size).toBe(0);
    expect(await prisma.tradeImage.count()).toBe(0);
  });

  it("says so when storage isn't configured", async () => {
    const plain = buildApp();
    const user = await signUp(plain, "plain@example.com");
    const { id } = (await user.post("/api/trades").send(trade())).body.trade;
    expect((await user.get("/api/features")).body).toEqual({ photos: false });
    expect((await user.get(`/api/trades/${id}/images`)).status).toBe(503);
  });
});
