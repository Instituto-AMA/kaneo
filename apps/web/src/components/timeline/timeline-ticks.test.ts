import { describe, expect, it } from "vite-plus/test";
import { buildTimelineRange } from "./timeline-scale";
import { buildTicks } from "./timeline-ticks";

describe("buildTicks", () => {
  it("builds month majors and week minors across two months", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15), new Date(2026, 1, 10)],
      "month",
      new Date(2026, 0, 15),
    );
    const { major, minor } = buildTicks(range, "month", "en-US");

    expect(major.map((tick) => tick.label)).toEqual([
      "Jan 2026",
      "Feb 2026",
      "Mar 2026",
    ]);
    expect(major[0].date).toEqual(new Date(2026, 0, 1));

    expect(minor[0].date).toEqual(new Date(2025, 11, 21));
    expect(minor[0].label).toBe("21");
    expect(minor.every((tick) => tick.date.getDay() === 0)).toBe(true);
  });

  it("keeps every tick inside the range", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15), new Date(2026, 1, 10)],
      "month",
      new Date(2026, 0, 15),
    );
    const { major, minor } = buildTicks(range, "month", "en-US");

    for (const tick of [...major, ...minor]) {
      expect(tick.date >= range.start).toBe(true);
      expect(tick.date <= range.end).toBe(true);
    }
  });

  it("labels the first and every January quarter major with the year", () => {
    const range = buildTimelineRange(
      [new Date(2026, 1, 10)],
      "quarter",
      new Date(2026, 1, 10),
    );
    const { major } = buildTicks(range, "quarter", "en-US");

    expect(major.map((tick) => tick.label)).toEqual(["Jan 2026", "Feb", "Mar"]);
  });

  it("labels the first quarter major with the year", () => {
    const range = buildTimelineRange(
      [new Date(2026, 3, 15)],
      "quarter",
      new Date(2026, 3, 15),
    );
    const { major } = buildTicks(range, "quarter", "en-US");

    expect(major.map((tick) => tick.label)).toEqual(["Mar 2026", "Apr", "May"]);
  });

  it("builds year majors and month minors", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "year",
      new Date(2026, 0, 15),
    );
    const { major, minor } = buildTicks(range, "year", "en-US");

    expect(major.map((tick) => tick.label)).toEqual(["2026"]);
    expect(minor.map((tick) => tick.label)).toEqual([
      "Nov",
      "Dec",
      "Jan",
      "Feb",
      "Mar",
      "Apr",
    ]);
  });

  it("builds week majors and day minors", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "week",
      new Date(2026, 0, 15),
    );
    const { major, minor } = buildTicks(range, "week", "en-US");

    expect(major[0].label).toBe("Dec 28");
    expect(minor[0].label).toBe("25");
    expect(minor).toHaveLength(range.days);
  });
});
