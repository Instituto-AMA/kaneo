import { describe, expect, it } from "vite-plus/test";
import { extendRange } from "./extend-range";
import { buildTimelineRange } from "./timeline-scale";

describe("extendRange", () => {
  const range = buildTimelineRange(
    [new Date(2026, 10, 10), new Date(2026, 11, 20)],
    "month",
    new Date(2026, 10, 15),
  );

  it("returns the same range when nothing is added", () => {
    expect(extendRange(range, 0, 0)).toBe(range);
  });

  it("moves the start earlier and the end later by whole days", () => {
    const grown = extendRange(range, 10, 5);
    expect(grown.days).toBe(range.days + 15);
    expect(grown.start.getDate()).not.toBe(range.start.getDate());
    expect(
      (range.start.getTime() - grown.start.getTime()) / 86_400_000,
    ).toBeCloseTo(10, 0);
  });
});
