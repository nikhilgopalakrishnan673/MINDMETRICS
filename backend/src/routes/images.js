// Photos attached to a trade, saved in the database. Mounted at /api/trades/:id/images.
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError, notFound } from "../lib/errors.js";
import { detectImageType } from "../lib/imageType.js";
import { MAX_IMAGES_PER_TRADE, MAX_IMAGE_BYTES } from "../rules/utils/validation.js";
import { getTrade } from "../services/trades.js";

// multer reads an uploaded file into memory. It accepts one file, in a form field called "image".
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0, parts: 1 },
  defParamCharset: "utf8", // keeps non-English file names readable
}).single("image");

// The columns sent to the frontend. "data" (the picture) is left out on purpose,
// so listing photos doesn't load every file.
const IMAGE_DETAILS = {
  id: true,
  tradeId: true,
  mimeType: true,
  sizeBytes: true,
  originalName: true,
  createdAt: true,
};

/** Adds the address where the frontend can load the picture. */
function toImage(row) {
  const { tradeId, ...details } = row;
  return { ...details, url: `/api/trades/${tradeId}/images/${row.id}` };
}

/** Finds one photo that belongs to this user and trade, or throws 404. */
async function findImage(req, columns) {
  const { id: tradeId, imageId } = req.params;
  let image = null;

  if (z.uuid().safeParse(imageId).success) {
    image = await prisma.tradeImage.findFirst({
      where: { id: imageId, tradeId, userId: req.userId },
      select: columns,
    });
  }

  if (!image) {
    throw notFound("That photo");
  }
  return image;
}

export default function imageRoutes() {
  // mergeParams lets these routes see the trade's :id from the parent address.
  const router = Router({ mergeParams: true });

  // Runs before every photo route: the trade must exist and belong to this user.
  router.use(async (req, res, next) => {
    await getTrade(req.userId, req.params.id);
    next();
  });

  // GET /api/trades/:id/images  → details of each photo
  router.get("/", async (req, res) => {
    const rows = await prisma.tradeImage.findMany({
      where: { tradeId: req.params.id, userId: req.userId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: IMAGE_DETAILS,
    });
    res.json({ images: rows.map(toImage) });
  });

  // GET /api/trades/:id/images/:imageId  → the picture itself
  router.get("/:imageId", async (req, res) => {
    const image = await findImage(req, { data: true, mimeType: true });
    res.type(image.mimeType);
    res.send(Buffer.from(image.data));
  });

  // POST /api/trades/:id/images  (multipart form, field "image")
  router.post("/", upload, async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "Choose an image to upload.");
    }

    const mimeType = detectImageType(req.file.buffer);
    if (!mimeType) {
      throw new HttpError(415, "Use a JPG, PNG, WebP or GIF image.");
    }

    const owner = { tradeId: req.params.id, userId: req.userId };
    const count = await prisma.tradeImage.count({ where: owner });
    if (count >= MAX_IMAGES_PER_TRADE) {
      throw new HttpError(409, `A trade can have up to ${MAX_IMAGES_PER_TRADE} photos.`);
    }

    const row = await prisma.tradeImage.create({
      data: {
        ...owner,
        data: req.file.buffer,
        mimeType,
        sizeBytes: req.file.size,
        originalName: req.file.originalname.slice(-255),
      },
      select: IMAGE_DETAILS,
    });
    res.status(201).json({ image: toImage(row) });
  });

  // DELETE /api/trades/:id/images/:imageId
  router.delete("/:imageId", async (req, res) => {
    const image = await findImage(req, { id: true });
    await prisma.tradeImage.delete({ where: { id: image.id } });
    res.status(204).end();
  });

  return router;
}
