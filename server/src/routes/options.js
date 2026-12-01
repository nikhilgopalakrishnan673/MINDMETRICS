// The trader's own entry methods, confluences and risk levels.
import { DEFAULT_OPTIONS } from "@mm/shared/constants/journalOptions.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "@mm/shared/utils/validation.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { notFound } from "../lib/errors.js";

const body = z
  .object({
    kind: z.enum(["entry", "pos", "neg", "risk"]),
    value: z.string().trim().min(1, "Type a name first.").max(MAX_OPTION_LENGTH, `Keep it under ${MAX_OPTION_LENGTH} characters.`),
  })
  .refine(({ kind, value }) => kind !== "risk" || value.length <= MAX_RISK_LENGTH, {
    path: ["value"],
    message: "That risk level is too long.",
  });

const select = { id: true, kind: true, value: true };

export default function optionRoutes() {
  const router = Router();

  router.get("/", async (req, res) => {
    const options = await prisma.customOption.findMany({ where: { userId: req.userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select });
    res.json({ options });
  });

  // Adding a name that already exists (in any letter case) returns the existing one.
  router.post("/", async (req, res) => {
    const { kind, value } = body.parse(req.body);
    const valueKey = value.toLowerCase();
    const builtIn = DEFAULT_OPTIONS[kind].find((o) => o.toLowerCase() === valueKey);
    if (builtIn) return res.json({ option: { id: null, kind, value: builtIn } });

    const option = await prisma.customOption.upsert({
      where: { userId_kind_valueKey: { userId: req.userId, kind, valueKey } },
      update: {},
      create: { userId: req.userId, kind, value, valueKey },
      select,
    });
    res.status(201).json({ option });
  });

  router.delete("/:id", async (req, res) => {
    if (!z.uuid().safeParse(req.params.id).success) throw notFound("That option");
    const { count } = await prisma.customOption.deleteMany({ where: { id: req.params.id, userId: req.userId } });
    if (!count) throw notFound("That option");
    res.status(204).end();
  });

  return router;
}
