import { describe, expect, it } from "vite-plus/test";
import { calendarDayKey, toCalendarIso } from "./calendar-date";

describe("calendar-date", () => {
  it("formats a local date as a yyyy-MM-dd calendar day key", () => {
    expect(calendarDayKey(new Date(2026, 4, 9, 23, 59, 59))).toBe("2026-05-09");
    expect(calendarDayKey(new Date(2026, 11, 31, 0, 0, 0))).toBe("2026-12-31");
  });

  it("serializes calendar-only dates at UTC noon to prevent timezone day shifts", () => {
    expect(toCalendarIso(new Date(2026, 5, 15, 0, 0, 0))).toBe(
      "2026-06-15T12:00:00.000Z",
    );
    expect(toCalendarIso(new Date(2026, 0, 1, 23, 45, 0))).toBe(
      "2026-01-01T12:00:00.000Z",
    );
  });
});
