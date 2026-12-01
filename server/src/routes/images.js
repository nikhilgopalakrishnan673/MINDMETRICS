// Photos attached to a trade. Mounted at /api/trades/:id/images.
import crypto from "node:crypto";
import { MAX_IMAGES_PER_TRADE, MAX_IMAGE_BYTES } from "@mm/shared/utils/validation.js";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError, notFound } from "../lib/errors.js";
import { detectImage } from "../lib/imageType.js";
import { removeFiles } from "../lib/storage.js";
import { getTrade } from "../services/trades.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0, parts: 1 },
  defParamCharset: "utf8", // keep non-English file names readable
}).single("image");

export default function imageRoutes(storage) {
  const router = Router({ mergeParams: true });

  const toImage = async ({ id, key, mimeType, sizeBytes, originalName, createdAt }) => ({
    id,
    url: await storage.url(key),
    mimeType,
    sizeBytes,
    originalName,
    createdAt: createdAt.toISOString(),
  });

  // Ownership is checked before any file is read.
  router.use(async (req, res, next) => {
    await getTrade(req.userId, req.params.id);
    if (!storage) throw new HttpError(503, "Photo upload isn’t set up on this server.");
    next();
  });

  router.get("/", async (req, res) => {
    const rows = await prisma.tradeImage.findMany({
      where: { tradeId: req.params.id, userId: req.userId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    res.json({ images: await Promise.all(rows.map(toImage)) });
  });

  router.post("/", upload, async (req, res) => {
    if (!req.file) throw new HttpError(400, "Choose an image to upload.");
    const type = detectImage(req.file.buffer);
    if (!type) throw new HttpError(415, "Use a JPG, PNG, WebP or GIF image.");

    const owner = { tradeId: req.params.id, userId: req.userId };
    if ((await prisma.tradeImage.count({ where: owner })) >= MAX_IMAGES_PER_TRADE) {
      throw new HttpError(409, `A trade can have up to ${MAX_IMAGES_PER_TRADE} photos.`);
    }

    const key = `users/${req.userId}/trades/${req.params.id}/${crypto.randomUUID()}.${type.extension}`;
    await storage.put(key, req.file.buffer, type.mimeType);
    try {
      const row = await prisma.tradeImage.create({
        data: { ...owner, key, mimeType: type.mimeType, sizeBytes: req.file.size, originalName: req.file.originalname.slice(-255) },
      });
      res.status(201).json({ image: await toImage(row) });
    } catch (error) {
      await removeFiles(storage, [key]); // don't keep a file nothing refers to
      throw error;
    }
  });

  router.delete("/:imageId", async (req, res) => {
    const { id: tradeId, imageId } = req.params;
    const image = z.uuid().safeParse(imageId).success
      ? await prisma.tradeImage.findFirst({ where: { id: imageId, tradeId, userId: req.userId } })
      : null;
    if (!image) throw notFound("That photo");
    await prisma.tradeImage.delete({ where: { id: image.id } });
    await removeFiles(storage, [image.key]);
    res.status(204).end();
  });

  return router;
}
