import { HTTPException } from "hono/http-exception";

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Normalizes bare `YYYY-MM-DD` calendar dates to UTC noon so every timezone
 * from UTC-11 to UTC+11 displays the same calendar day.
 */
export function normalizeCalendarDateInput(value: string): string {
  return DATE_ONLY_PATTERN.test(value) ? `${value}T12:00:00.000Z` : value;
}

export function parseMilestoneDate(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const parsed = new Date(normalizeCalendarDateInput(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new HTTPException(400, { message: "Invalid date" });
  }

  return parsed;
}

export function assertMilestoneRange(start: Date | null, target: Date | null) {
  if (
    start &&
    target &&
    start.toISOString().slice(0, 10) > target.toISOString().slice(0, 10)
  ) {
    throw new HTTPException(400, {
      message: "The start date can't be after the target date",
    });
  }
}
