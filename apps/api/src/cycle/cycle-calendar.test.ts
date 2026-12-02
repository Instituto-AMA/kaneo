import { describe, expect, it } from "vite-plus/test";
import {
  addDays,
  currentCycleStart,
  diffDays,
  isValidTimeZone,
  nextRange,
  todayIn,
} from "./cycle-calendar";

describe("cycle-calendar", () => {
  it("resolves todayIn across midnight in America/Sao_Paulo", () => {
    // 2026-03-01T02:59:59Z is 2026-02-28 23:59:59 in America/Sao_Paulo (UTC-3)
    expect(
      todayIn("America/Sao_Paulo", new Date("2026-03-01T02:59:59.000Z")),
    ).toBe("2026-02-28");

    // One second later (03:00:00Z) is 2026-03-01 00:00:00 in America/Sao_Paulo
    expect(
      todayIn("America/Sao_Paulo", new Date("2026-03-01T03:00:00.000Z")),
    ).toBe("2026-03-01");
  });

  it("validates IANA time zones", () => {
    expect(isValidTimeZone("America/Sao_Paulo")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(isValidTimeZone(" UTC ")).toBe(false);
  });

  it("finds the most recent weekday on or before today for weekly cadences", () => {
    // 2026-12-01 is Tuesday (weekday 2)
    expect(
      currentCycleStart({ cadence: "week", startWeekday: 1 }, "2026-12-01"),
    ).toBe("2026-11-30");

    // Exact match: 2026-11-30 is Monday (weekday 1)
    expect(
      currentCycleStart(
        { cadence: "two_weeks", startWeekday: 1 },
        "2026-11-30",
      ),
    ).toBe("2026-11-30");

    // Sunday (weekday 0) looking back to Monday (weekday 1) crosses month boundary
    expect(
      currentCycleStart({ cadence: "week", startWeekday: 1 }, "2026-03-01"),
    ).toBe("2026-02-23");

    // Custom start weekday: Friday (weekday 5)
    expect(
      currentCycleStart({ cadence: "week", startWeekday: 5 }, "2026-12-01"),
    ).toBe("2026-11-27");
  });

  it("returns the first day of the month for monthly cadence", () => {
    expect(
      currentCycleStart({ cadence: "month", startWeekday: 1 }, "2026-02-28"),
    ).toBe("2026-02-01");
    expect(
      currentCycleStart({ cadence: "month", startWeekday: 4 }, "2026-12-31"),
    ).toBe("2026-12-01");
  });

  it("advances ranges across month turns, February, leap years, and year turns", () => {
    expect(nextRange("week", "2026-02-25")).toEqual({
      startsOn: "2026-02-25",
      endsOn: "2026-03-04",
    });

    expect(nextRange("two_weeks", "2024-02-20")).toEqual({
      startsOn: "2024-02-20",
      endsOn: "2024-03-05",
    });

    // Regular February (28 days)
    expect(nextRange("month", "2026-02-01")).toEqual({
      startsOn: "2026-02-01",
      endsOn: "2026-03-01",
    });

    // Leap year February (29 days) and clamping from Jan 31
    expect(nextRange("month", "2024-01-31")).toEqual({
      startsOn: "2024-01-31",
      endsOn: "2024-02-29",
    });
    expect(nextRange("month", "2026-01-31")).toEqual({
      startsOn: "2026-01-31",
      endsOn: "2026-02-28",
    });

    // Year turn
    expect(nextRange("month", "2026-12-01")).toEqual({
      startsOn: "2026-12-01",
      endsOn: "2027-01-01",
    });

    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDays("2026-02-01", "2026-03-01")).toBe(28);
    expect(diffDays("2024-02-01", "2024-03-01")).toBe(29);
  });
});
