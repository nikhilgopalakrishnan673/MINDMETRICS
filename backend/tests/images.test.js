// Trade photos, which are saved inside the database.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp, prisma, resetDatabase, signUp, trade } from "./helpers.js";

const app = buildApp();

// The first 8 bytes mark a PNG file; the rest is filler.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

let me;
let tradeId;

function upload(buffer = PNG, name = "chart.png", agent = me) {
  return agent.post(`/api/trades/${tradeId}/images`).attach("image", buffer, name);
}

beforeEach(async () => {
  await resetDatabase();
  me = await signUp(app);
  const res = await me.post("/api/trades").send(trade());
  tradeId = res.body.trade.id;
});
afterAll(() => prisma.$disconnect());

describe("trade photos", () => {
  it("saves the picture in the database and serves it back unchanged", async () => {
    const res = await upload();
    expect(res.status).toBe(201);
    expect(res.body.image).toMatchObject({ mimeType: "image/png", sizeBytes: PNG.length, originalName: "chart.png" });
    expect(res.body.image.url).toBe(`/api/trades/${tradeId}/images/${res.body.image.id}`);
    expect(res.body.image.data).toBeUndefined();

    const picture = await me.get(res.body.image.url);
    expect(picture.headers["content-type"]).toBe("image/png");
    expect(picture.headers["x-content-type-options"]).toBe("nosniff");
    expect(Buffer.compare(picture.body, PNG)).toBe(0);

    const list = await me.get(`/api/trades/${tradeId}/images`);
    expect(list.body.images).toHaveLength(1);
    expect(list.body.images[0].data).toBeUndefined();
  });

  it("judges the type by content, not by name, and enforces 5 MB", async () => {
    const fake = await upload(Buffer.from("<svg onload=alert(1)>"), "innocent.png");
    const tooBig = await upload(Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]));

    expect(fake.status).toBe(415);
    expect(tooBig.status).toBe(413);
    expect(await prisma.tradeImage.count()).toBe(0);
  });

  it("limits the number of photos per trade", async () => {
    for (let i = 0; i < 6; i++) {
      expect((await upload()).status).toBe(201);
    }
    expect((await upload()).status).toBe(409);
  });

  it("is closed to other users", async () => {
    const { id, url } = (await upload()).body.image;
    const other = await signUp(app, "other@example.com");

    expect((await upload(PNG, "x.png", other)).status).toBe(404);
    expect((await other.get(`/api/trades/${tradeId}/images`)).status).toBe(404);
    expect((await other.get(url)).status).toBe(404);
    expect((await other.delete(`/api/trades/${tradeId}/images/${id}`)).status).toBe(404);
    expect(await prisma.tradeImage.count()).toBe(1);
  });

  it("deletes a single photo, and all photos with their trade", async () => {
    const { id, url } = (await upload()).body.image;
    await upload();
    await upload();

    expect((await me.delete(`/api/trades/${tradeId}/images/${id}`)).status).toBe(204);
    expect((await me.get(url)).status).toBe(404);
    expect(await prisma.tradeImage.count()).toBe(2);

    expect((await me.delete(`/api/trades/${tradeId}`)).status).toBe(204);
    expect(await prisma.tradeImage.count()).toBe(0);
  });
});
