import { describe, expect, it } from "vite-plus/test";
import { barGeometry } from "./bar-geometry";
import { buildTimelineRange, dateToX } from "./timeline-scale";

const range = buildTimelineRange(
  [new Date(2026, 0, 15)],
  "month",
  new Date(2026, 0, 15),
);

describe("barGeometry", () => {
  it("builds a bar from the start to the end date", () => {
    const start = new Date(2026, 0, 10);
    const end = new Date(2026, 0, 12);

    expect(barGeometry(start, end, range, "month")).toEqual({
      kind: "bar",
      x: dateToX(start, range, "month"),
      width: 3 * 14,
    });
  });

  it("swaps reversed dates", () => {
    const start = new Date(2026, 0, 12);
    const end = new Date(2026, 0, 10);

    expect(barGeometry(start, end, range, "month")).toEqual({
      kind: "bar",
      x: dateToX(end, range, "month"),
      width: 3 * 14,
    });
  });

  it("builds a diamond for a single date", () => {
    const date = new Date(2026, 0, 10);

    expect(barGeometry(date, null, range, "month")).toEqual({
      kind: "diamond",
      x: dateToX(date, range, "month") + 14 / 2,
    });
    expect(barGeometry(null, date, range, "month")).toEqual({
      kind: "diamond",
      x: dateToX(date, range, "month") + 14 / 2,
    });
  });

  it("returns null without dates", () => {
    expect(barGeometry(null, null, range, "month")).toBeNull();
  });
});
