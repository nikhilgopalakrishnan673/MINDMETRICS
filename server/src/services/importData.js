// Loads data exported from the old browser-only version into one account. Safe to run twice:
// trades are matched on their original id, options on their name.
import { DEFAULT_OPTIONS } from "@mm/shared/constants/journalOptions.js";
import { MAX_NOTES_LENGTH, normalizeStoredTrade } from "@mm/shared/utils/trade.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "@mm/shared/utils/validation.js";
import { prisma } from "../db.js";
import { toDbDate } from "./trades.js";

// localStorage values are strings; accept them either raw or already parsed.
const parsed = (value) => (typeof value === "string" ? JSON.parse(value) : value);

/** Accepts a bare array of trades, or an object keyed by the old localStorage names. */
export function readExport(json) {
  if (Array.isArray(json)) return { trades: json, custom: null };
  const trades = parsed(json?.["tj-trades-v1"] ?? json?.trades);
  if (!Array.isArray(trades)) throw new Error('No trades found. Expected an array, or an object with a "tj-trades-v1" key.');
  return { trades, custom: parsed(json["tj-custom"] ?? json.custom ?? null) };
}

/** @returns {Promise<{ imported: number, alreadyThere: number, options: number, warnings: string[] }>} */
export async function importData(userId, json) {
  const { trades, custom } = readExport(json);
  const warnings = [];

  const fit = (value, max, label, id) => {
    if (value.length <= max) return value;
    warnings.push(`Trade ${id}: ${label} was longer than ${max} characters and was shortened.`);
    return value.slice(0, max);
  };

  const rows = [];
  trades.forEach((raw, index) => {
    const t = normalizeStoredTrade(raw);
    if (!t) return warnings.push(`Record ${index + 1} is damaged and was skipped (the old app skipped it too).`);
    if (t.pair.length > 12 || Math.abs(t.pnl) >= 1e10) return warnings.push(`Trade ${t.id}: pair or P&L is out of range, skipped.`);

    const createdAt = new Date(t.createdAt);
    const updatedAt = new Date(t.updatedAt);
    const items = (list, label) => list.map((x) => fit(x, MAX_OPTION_LENGTH, label, t.id));
    rows.push({
      userId,
      sourceId: t.id,
      date: toDbDate(t.date),
      pair: t.pair,
      type: t.type,
      entryMethod: fit(t.entryMethod, MAX_OPTION_LENGTH, "entry method", t.id),
      marketConditions: items(t.marketConditions, "a market condition"),
      positiveConfluences: items(t.positiveConfluences, "a confluence"),
      negativeConfluences: items(t.negativeConfluences, "a confluence"),
      riskLevel: fit(t.riskLevel, MAX_RISK_LENGTH, "risk level", t.id),
      rrRatio: t.rrRatio,
      maxRr: t.maxRr,
      result: t.result,
      pnl: t.pnl,
      notes: fit(t.notes, MAX_NOTES_LENGTH, "notes", t.id),
      createdAt: Number.isNaN(createdAt.getTime()) ? new Date(0) : createdAt,
      updatedAt: Number.isNaN(updatedAt.getTime()) ? new Date(0) : updatedAt,
    });
  });

  const options = [];
  for (const kind of Object.keys(DEFAULT_OPTIONS)) {
    const max = kind === "risk" ? MAX_RISK_LENGTH : MAX_OPTION_LENGTH;
    for (const value of Array.isArray(custom?.[kind]) ? custom[kind] : []) {
      if (typeof value !== "string" || !value.trim()) continue;
      const clean = value.trim().slice(0, max);
      if (DEFAULT_OPTIONS[kind].some((o) => o.toLowerCase() === clean.toLowerCase())) continue;
      options.push({ userId, kind, value: clean, valueKey: clean.toLowerCase() });
    }
  }

  const [tradeResult, optionResult] = await prisma.$transaction([
    prisma.trade.createMany({ data: rows, skipDuplicates: true }),
    prisma.customOption.createMany({ data: options, skipDuplicates: true }),
  ]);

  return { imported: tradeResult.count, alreadyThere: rows.length - tradeResult.count, options: optionResult.count, warnings };
}
