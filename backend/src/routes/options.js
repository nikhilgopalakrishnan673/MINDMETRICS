// The trader's own entry methods, confluences and risk levels. Mounted at /api/options.
// The built-in ones are listed in rules/constants/journalOptions.js and are not stored.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { notFound } from "../lib/errors.js";
import { DEFAULT_OPTIONS } from "../rules/constants/journalOptions.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "../rules/utils/validation.js";

const optionBody = z
  .object({
    kind: z.enum(["entry", "pos", "neg", "risk"]),
    value: z
      .string()
      .trim()
      .min(1, "Type a name first.")
      .max(MAX_OPTION_LENGTH, `Keep it under ${MAX_OPTION_LENGTH} characters.`),
  })
  // Risk levels have a shorter column in the database.
  .refine((option) => option.kind !== "risk" || option.value.length <= MAX_RISK_LENGTH, {
    path: ["value"],
    message: "That risk level is too long.",
  });

const OPTION_COLUMNS = { id: true, kind: true, value: true };

export default function optionRoutes() {
  const router = Router();

  // GET /api/options
  router.get("/", async (req, res) => {
    const options = await prisma.customOption.findMany({
      where: { userId: req.userId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: OPTION_COLUMNS,
    });
    res.json({ options });
  });

  // POST /api/options  { kind, value }
  // Adding a name that already exists (in any letter case) returns the existing one.
  router.post("/", async (req, res) => {
    const { kind, value } = optionBody.parse(req.body);
    const valueKey = value.toLowerCase();

    const builtIn = DEFAULT_OPTIONS[kind].find((name) => name.toLowerCase() === valueKey);
    if (builtIn) {
      return res.json({ option: { id: null, kind, value: builtIn } });
    }

    // "upsert" means: update the row if it exists (here: change nothing), otherwise create it.
    const option = await prisma.customOption.upsert({
      where: { userId_kind_valueKey: { userId: req.userId, kind, valueKey } },
      update: {},
      create: { userId: req.userId, kind, value, valueKey },
      select: OPTION_COLUMNS,
    });
    res.status(201).json({ option });
  });

  // DELETE /api/options/:id
  router.delete("/:id", async (req, res) => {
    const { id } = req.params;
    let deletedCount = 0;

    if (z.uuid().safeParse(id).success) {
      // deleteMany lets us require the owner as well as the id.
      const result = await prisma.customOption.deleteMany({ where: { id, userId: req.userId } });
      deletedCount = result.count;
    }

    if (deletedCount === 0) {
      throw notFound("That option");
    }
    res.status(204).end();
  });

  return router;
}
