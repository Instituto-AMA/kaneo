import { format } from "date-fns";

/**
 * Formats a local Date as a `yyyy-MM-dd` calendar day key (no time component).
 */
export function calendarDayKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Serializes a calendar-only local Date as UTC noon (`YYYY-MM-DDT12:00:00.000Z`)
 * so that every timezone from UTC-11 to UTC+11 parses the exact same calendar day.
 */
export function toCalendarIso(date: Date): string {
  return `${format(date, "yyyy-MM-dd")}T12:00:00.000Z`;
}
