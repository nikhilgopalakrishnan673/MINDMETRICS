// Brings data from the old browser-only version into one account (used by scripts/import-localstorage.js).
// Running it twice is safe: trades are matched on their old id, options on their name.
import { prisma } from "../db.js";
import { toDatabaseDate } from "../lib/dates.js";
import { DEFAULT_OPTIONS } from "../rules/constants/journalOptions.js";
import { MAX_NOTES_LENGTH, normalizeStoredTrade } from "../rules/utils/trade.js";
import { MAX_OPTION_LENGTH, MAX_RISK_LENGTH } from "../rules/utils/validation.js";

/** The browser stored text, so a value may still need turning from JSON into a real object. */
function parseIfText(value) {
  if (typeof value === "string") return JSON.parse(value);
  return value;
}

/** Accepts either a plain list of trades, or an object using the old storage names. */
export function readExport(json) {
  if (Array.isArray(json)) {
    return { trades: json, custom: null };
  }

  const trades = parseIfText(json?.["tj-trades-v1"] ?? json?.trades);
  if (!Array.isArray(trades)) {
    throw new Error('No trades found. Expected a list, or an object with a "tj-trades-v1" key.');
  }
  return { trades, custom: parseIfText(json["tj-custom"] ?? json.custom ?? null) };
}

/** A stored date and time, or 1970 when it can't be read. */
function readTimestamp(text) {
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return new Date(0);
  return date;
}

/** Turns the old trades into database rows. Problems are added to `warnings`. */
function buildTradeRows(userId, trades, warnings) {
  const rows = [];

  trades.forEach((raw, index) => {
    const trade = normalizeStoredTrade(raw);
    if (!trade) {
      warnings.push(`Record ${index + 1} is damaged and was skipped (the old app skipped it too).`);
      return;
    }
    if (trade.pair.length > 12 || Math.abs(trade.pnl) >= 1e10) {
      warnings.push(`Trade ${trade.id}: pair or P&L is out of range, skipped.`);
      return;
    }

    // Shortens text that wouldn't fit in its database column.
    const fit = (text, max, label) => {
      if (text.length <= max) return text;
      warnings.push(`Trade ${trade.id}: ${label} was longer than ${max} characters and was shortened.`);
      return text.slice(0, max);
    };
    const fitList = (list, label) => list.map((text) => fit(text, MAX_OPTION_LENGTH, label));

    rows.push({
      userId,
      sourceId: trade.id,
      date: toDatabaseDate(trade.date),
      pair: trade.pair,
      type: trade.type,
      entryMethod: fit(trade.entryMethod, MAX_OPTION_LENGTH, "entry method"),
      marketConditions: fitList(trade.marketConditions, "a market condition"),
      positiveConfluences: fitList(trade.positiveConfluences, "a confluence"),
      negativeConfluences: fitList(trade.negativeConfluences, "a confluence"),
      riskLevel: fit(trade.riskLevel, MAX_RISK_LENGTH, "risk level"),
      rrRatio: trade.rrRatio,
      maxRr: trade.maxRr,
      result: trade.result,
      pnl: trade.pnl,
      notes: fit(trade.notes, MAX_NOTES_LENGTH, "notes"),
      createdAt: readTimestamp(trade.createdAt),
      updatedAt: readTimestamp(trade.updatedAt),
    });
  });

  return rows;
}

/** Turns the old custom options into database rows, leaving out the built-in names. */
function buildOptionRows(userId, custom) {
  const rows = [];

  for (const kind of Object.keys(DEFAULT_OPTIONS)) {
    const values = Array.isArray(custom?.[kind]) ? custom[kind] : [];
    const maxLength = kind === "risk" ? MAX_RISK_LENGTH : MAX_OPTION_LENGTH;

    for (const value of values) {
      if (typeof value !== "string" || !value.trim()) continue;

      const clean = value.trim().slice(0, maxLength);
      const valueKey = clean.toLowerCase();
      const isBuiltIn = DEFAULT_OPTIONS[kind].some((name) => name.toLowerCase() === valueKey);
      if (isBuiltIn) continue;

      rows.push({ userId, kind, value: clean, valueKey });
    }
  }

  return rows;
}

/** @returns {Promise<{ imported: number, alreadyThere: number, options: number, warnings: string[] }>} */
export async function importData(userId, json) {
  const { trades, custom } = readExport(json);
  const warnings = [];
  const tradeRows = buildTradeRows(userId, trades, warnings);
  const optionRows = buildOptionRows(userId, custom);

  // A transaction saves both or neither. skipDuplicates ignores rows already imported.
  const [tradeResult, optionResult] = await prisma.$transaction([
    prisma.trade.createMany({ data: tradeRows, skipDuplicates: true }),
    prisma.customOption.createMany({ data: optionRows, skipDuplicates: true }),
  ]);

  return {
    imported: tradeResult.count,
    alreadyThere: tradeRows.length - tradeResult.count,
    options: optionResult.count,
    warnings,
  };
}
