/**
 * Slugs of final columns whose tasks were dropped rather than finished.
 * Columns have no "canceled" kind, so milestone progress recognises the names
 * that imports and teams use for one (Linear's Canceled and Duplicate states
 * among them). Keep in sync with the API copy in
 * `apps/api/src/milestone/canceled-column-slugs.ts`.
 */
const CANCELED_COLUMN_SLUGS = new Set([
  "canceled",
  "cancelled",
  "cancelado",
  "cancelada",
  "duplicate",
  "duplicated",
  "duplicado",
  "duplicada",
  "won-t-do",
  "wont-do",
  "won-t-fix",
  "wontfix",
]);

/** A suffixed slug, such as `canceled-2`, matches too. */
export function isCanceledColumn(column: {
  slug: string;
  isFinal?: boolean | null;
}): boolean {
  if (!column.isFinal) return false;
  return CANCELED_COLUMN_SLUGS.has(column.slug.replace(/-\d+$/, ""));
}
