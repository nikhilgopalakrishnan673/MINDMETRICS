// Moving between "YYYY-MM-DD" text (what the frontend uses) and database dates.

/** "2026-01-15" becomes a database date. */
export function toDatabaseDate(text) {
  return new Date(`${text}T00:00:00Z`);
}

/** A database date becomes "2026-01-15". */
export function toDateText(date) {
  return date.toISOString().slice(0, 10);
}

/** A Prisma filter for "between from and to". Either end may be left out. */
export function dateRange(from, to) {
  if (!from && !to) return undefined;

  const range = {};
  if (from) range.gte = toDatabaseDate(from); // gte = greater than or equal
  if (to) range.lte = toDatabaseDate(to); // lte = less than or equal
  return range;
}
