// Trade validation and storage. The rules are the shared ones the form uses (shared/utils/trade.js),
// applied again here because browser checks can be bypassed. Every query is filtered by userId.
import { MAX_NOTES_LENGTH, validateTradeForm } from "@mm/shared/utils/trade.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "@mm/shared/utils/validation.js";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError, notFound } from "../lib/errors.js";

const text = (max) => z.string().max(max, `Keep this under ${max} characters.`);
const list = (max = MAX_OPTION_LENGTH, count = 50) => z.array(text(max)).max(count);
const numberish = z.union([z.number(), z.string().max(30), z.null()]);
const optionalNumber = (limit) => z.number().positive().lt(limit).nullable();

const FIELDS = {
  pair: text(12),
  date: text(10),
  type: text(10),
  entryMethod: text(MAX_OPTION_LENGTH),
  marketConditions: list(),
  positiveConfluences: list(),
  negativeConfluences: list(),
  riskLevel: text(MAX_RISK_LENGTH),
  rrRatio: numberish,
  maxRr: numberish,
  result: text(10),
  pnl: numberish,
  notes: text(MAX_NOTES_LENGTH * 2), // the shared rule reports the real limit after trimming

  // Optional details with no form fields yet.
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30.").nullable(),
  entryPrice: optionalNumber(1e12),
  exitPrice: optionalNumber(1e12),
  size: optionalNumber(1e14),
  stopLoss: optionalNumber(1e12),
  takeProfit: optionalNumber(1e12),
  rMultiple: z.number().min(-1000).max(1000).nullable(),
  session: z.enum(["SYDNEY", "TOKYO", "LONDON", "NEW_YORK"]).nullable(),
  strategy: text(MAX_OPTION_LENGTH).nullable(),
  emotions: list(40, 20),
  tags: list(40, 20),
};
const EXTRA_FIELDS = ["time", "entryPrice", "exitPrice", "size", "stopLoss", "takeProfit", "rMultiple", "session", "strategy", "emotions", "tags"];

/** Any subset of the fields; unknown keys (id, userId, …) are dropped. */
export const tradeBody = z.object(FIELDS).partial();

const CREATE_DEFAULTS = { marketConditions: [], positiveConfluences: [], negativeConfluences: [], notes: "" };

const DECIMALS = ["pnl", "entryPrice", "exitPrice", "size", "stopLoss", "takeProfit"];

/** Database row → the plain trade object the client works with. */
export function toTrade(row) {
  const { userId, sourceId, ...trade } = row;
  for (const key of DECIMALS) if (trade[key] != null) trade[key] = Number(trade[key]);
  return {
    ...trade,
    date: row.date.toISOString().slice(0, 10),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const toDbDate = (iso) => new Date(`${iso}T00:00:00Z`);

// The trader's "today" can be up to 14 hours ahead of the server's clock.
const latestDateAnywhere = () => new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);

/** Validates a complete trade and returns the columns to store. Throws 400 or 409. */
async function check(userId, input, editingId = null) {
  const form = {
    ...input,
    rrRatio: input.rrRatio ?? "",
    maxRr: input.maxRr ?? "",
    pnl: input.pnl ?? "",
  };
  for (const key of ["marketConditions", "positiveConfluences", "negativeConfluences"]) form[key] ??= [];

  const options = { editingId, maxDate: latestDateAnywhere() };
  const first = validateTradeForm(form, options);
  if (!first.values) throw new HttpError(400, Object.values(first.errors)[0], first.errors);

  // Only trades that could be identical need loading for the duplicate check.
  const { date, pair, type, result } = first.values;
  const similar = await prisma.trade.findMany({ where: { userId, date: toDbDate(date), pair, type, result } });
  const { errors, values } = validateTradeForm(form, { ...options, existingTrades: similar.map(toTrade) });
  if (!values) throw new HttpError(409, errors.form, errors);

  for (const key of EXTRA_FIELDS) if (input[key] !== undefined) values[key] = input[key];
  return { ...values, date: toDbDate(values.date) };
}

export async function getTrade(userId, id) {
  const row = z.uuid().safeParse(id).success ? await prisma.trade.findFirst({ where: { id, userId } }) : null;
  if (!row) throw notFound("That trade");
  return toTrade(row);
}

export async function createTrade(userId, body) {
  const data = await check(userId, { ...CREATE_DEFAULTS, ...body });
  return toTrade(await prisma.trade.create({ data: { ...data, userId } }));
}

export async function updateTrade(userId, id, body) {
  const existing = await getTrade(userId, id);
  const data = await check(userId, { ...existing, ...body }, id);
  return toTrade(await prisma.trade.update({ where: { id, userId }, data }));
}

/** Deletes the trade and returns the storage keys of its photos, for the caller to remove. */
export async function deleteTrade(userId, id) {
  await getTrade(userId, id);
  const images = await prisma.tradeImage.findMany({ where: { tradeId: id, userId }, select: { key: true } });
  await prisma.trade.delete({ where: { id, userId } });
  return images.map((image) => image.key);
}
