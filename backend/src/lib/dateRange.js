/** A Prisma date filter for optional inclusive "YYYY-MM-DD" bounds. */
export const dateRange = (from, to, toDbDate) =>
  from || to ? { ...(from && { gte: toDbDate(from) }), ...(to && { lte: toDbDate(to) }) } : undefined;
