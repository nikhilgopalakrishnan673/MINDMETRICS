// Reading and writing trades.
//
// Two rules to keep in mind when changing this file:
//   1. Every database query includes `userId`, so nobody can reach another person's trades.
//   2. The checks in rules/utils/trade.js run here again, even though the form already ran them,
//      because anyone can send requests without using the form (for example with Postman).
import { z } from "zod";
import { prisma } from "../db.js";
import { dateRange, toDatabaseDate, toDateText } from "../lib/dates.js";
import { HttpError, notFound } from "../lib/errors.js";
import { MAX_NOTES_LENGTH, validateTradeForm } from "../rules/utils/trade.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "../rules/utils/validation.js";

// ---------------------------------------------------------------------------
// What a request may contain
// ---------------------------------------------------------------------------

/** Text up to `max` characters. */
function textField(max) {
  return z.string().max(max, `Keep this under ${max} characters.`);
}

const listField = z.array(textField(MAX_OPTION_LENGTH)).max(50);

// Numbers may arrive as 2.5 or as the text "2.5" typed into a form.
const numberField = z.union([z.number(), z.string().max(30), z.null()]);

// Any of these fields may be sent. Anything else (such as "id" or "userId") is ignored.
export const tradeBody = z
  .object({
    pair: textField(12),
    date: textField(10),
    type: textField(10),
    entryMethod: textField(MAX_OPTION_LENGTH),
    marketConditions: listField,
    positiveConfluences: listField,
    negativeConfluences: listField,
    riskLevel: textField(MAX_RISK_LENGTH),
    rrRatio: numberField,
    maxRr: numberField,
    result: textField(10),
    pnl: numberField,
    // Twice the limit here: the real limit is checked after spaces are trimmed.
    notes: textField(MAX_NOTES_LENGTH * 2),
  })
  .partial();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Turns a database row into the trade object sent to the frontend. */
export function toTrade(row) {
  const { userId, sourceId, ...trade } = row; // these two stay on the server

  return {
    ...trade,
    date: toDateText(row.date),
    pnl: Number(row.pnl), // the database stores money as an exact "Decimal"
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** The latest date accepted: a trader's "today" can be up to 14 hours ahead of the server. */
function latestDateAnywhere() {
  const fourteenHours = 14 * 60 * 60 * 1000;
  return toDateText(new Date(Date.now() + fourteenHours));
}

/**
 * Checks a complete trade and returns the values to save.
 * Throws a 400 error for a wrong value, or 409 when the same trade already exists.
 * `editingId` is the trade being changed, so it isn't counted as its own duplicate.
 */
async function checkTrade(userId, input, editingId = null) {
  // The shared rules expect form values, where an empty box is "".
  const form = {
    ...input,
    rrRatio: input.rrRatio ?? "",
    maxRr: input.maxRr ?? "",
    pnl: input.pnl ?? "",
  };
  const options = { editingId, maxDate: latestDateAnywhere() };

  // First check: are the values themselves valid?
  const firstCheck = validateTradeForm(form, options);
  if (!firstCheck.values) {
    const message = Object.values(firstCheck.errors)[0];
    throw new HttpError(400, message, firstCheck.errors);
  }

  // Second check: is it a duplicate? Only trades that could be identical are loaded.
  const { date, pair, type, result } = firstCheck.values;
  const similarRows = await prisma.trade.findMany({
    where: { userId, date: toDatabaseDate(date), pair, type, result },
  });
  const { errors, values } = validateTradeForm(form, {
    ...options,
    existingTrades: similarRows.map(toTrade),
  });
  if (!values) {
    throw new HttpError(409, errors.form, errors);
  }

  return { ...values, date: toDatabaseDate(values.date) };
}

// ---------------------------------------------------------------------------
// The actions used by routes/trades.js
// ---------------------------------------------------------------------------

/** One page of the user's trades, newest first. */
export async function listTrades(userId, { page, limit, pair, type, result, from, to }) {
  // Filters that weren't sent are `undefined`, and Prisma ignores those.
  const where = { userId, pair, type, result, date: dateRange(from, to) };

  const rows = await prisma.trade.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * limit, // how many to jump over
    take: limit, // how many to return
  });
  const total = await prisma.trade.count({ where });

  return {
    trades: rows.map(toTrade),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

/** One trade, or a 404 error when it doesn't exist or belongs to someone else. */
export async function getTrade(userId, id) {
  let row = null;

  // The database would fail on an id that isn't a UUID, so check that first.
  if (z.uuid().safeParse(id).success) {
    row = await prisma.trade.findFirst({ where: { id, userId } });
  }

  if (!row) {
    throw notFound("That trade");
  }
  return toTrade(row);
}

export async function createTrade(userId, input) {
  const defaults = {
    marketConditions: [],
    positiveConfluences: [],
    negativeConfluences: [],
    notes: "",
  };
  const values = await checkTrade(userId, { ...defaults, ...input });

  const row = await prisma.trade.create({ data: { ...values, userId } });
  return toTrade(row);
}

export async function updateTrade(userId, id, changes) {
  const existing = await getTrade(userId, id);

  // Check the trade as it will look after the change.
  const values = await checkTrade(userId, { ...existing, ...changes }, id);

  const row = await prisma.trade.update({ where: { id, userId }, data: values });
  return toTrade(row);
}

export async function deleteTrade(userId, id) {
  await getTrade(userId, id); // gives the friendly 404

  // The database deletes the trade's photos too (onDelete: Cascade in the schema).
  await prisma.trade.delete({ where: { id, userId } });
}
