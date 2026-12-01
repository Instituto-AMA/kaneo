/**
 * Slugs of final columns whose tasks were dropped rather than finished.
 * Columns have no "canceled" kind, so milestone progress recognises the names
 * that imports and teams use for one (Linear's Canceled and Duplicate states
 * among them) and leaves those tasks out of the count. A suffixed slug, such
 * as `canceled-2`, matches too. Keep in sync with the web copy in
 * `apps/web/src/components/milestones/canceled-column.ts`.
 */
export const CANCELED_COLUMN_SLUGS = [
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
] as const;
