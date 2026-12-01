import { describe, expect, it } from "vite-plus/test";
import {
  PIXELS_PER_DAY,
  buildTimelineRange,
  dateToX,
  timelineWidth,
  xToDate,
} from "./timeline-scale";

describe("buildTimelineRange", () => {
  it("pads the range around the covered months and counts the days", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "month",
      new Date(2026, 0, 20),
    );

    expect(range.start).toEqual(new Date(2025, 11, 18));
    expect(range.end).toEqual(new Date(2026, 1, 14));
    expect(range.days).toBe(59);
  });

  it("uses the padding of each zoom level", () => {
    const week = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "week",
      new Date(2026, 0, 15),
    );
    const quarter = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "quarter",
      new Date(2026, 0, 15),
    );
    const year = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "year",
      new Date(2026, 0, 15),
    );

    expect(week.start).toEqual(new Date(2025, 11, 25));
    expect(week.end).toEqual(new Date(2026, 1, 7));
    expect(week.days).toBe(45);

    expect(quarter.start).toEqual(new Date(2025, 11, 1));
    expect(quarter.end).toEqual(new Date(2026, 2, 3));
    expect(quarter.days).toBe(93);

    expect(year.start).toEqual(new Date(2025, 9, 31));
    expect(year.end).toEqual(new Date(2026, 3, 3));
  });

  it("falls back to today when there is no date", () => {
    const range = buildTimelineRange([], "month", new Date(2026, 0, 15));

    expect(range.start).toEqual(new Date(2025, 11, 18));
    expect(range.end).toEqual(new Date(2026, 1, 14));
  });
});

describe("dateToX and xToDate", () => {
  const range = buildTimelineRange(
    [new Date(2026, 0, 15)],
    "month",
    new Date(2026, 0, 15),
  );

  it("maps a date to its offset from the range start", () => {
    expect(dateToX(new Date(2026, 0, 20), range, "month")).toBe(33 * 14);
    expect(dateToX(range.start, range, "month")).toBe(0);
  });

  it("round trips a date back from a pixel offset", () => {
    const date = new Date(2026, 0, 20);
    const x = dateToX(date, range, "month");

    expect(xToDate(x, range, "month")).toEqual(date);
    expect(xToDate(x + 5, range, "month")).toEqual(date);
  });
});

describe("timelineWidth", () => {
  it("multiplies the days of the range by the zoom scale", () => {
    const range = buildTimelineRange(
      [new Date(2026, 0, 15)],
      "month",
      new Date(2026, 0, 15),
    );

    expect(timelineWidth(range, "month")).toBe(
      range.days * PIXELS_PER_DAY.month,
    );
  });
});
