import { describe, expect, it } from "vite-plus/test";
import { type PlacedBar, timelineArrows } from "./timeline-arrows";

const bar = (
  startX: number,
  endX: number,
  row: number,
  start: string,
  end: string,
): PlacedBar => ({
  startX,
  endX,
  centerY: row * 48 + 24,
  rowTop: row * 48,
  rowBottom: row * 48 + 48,
  start: new Date(start),
  end: new Date(end),
});

const bars = new Map([
  ["a", bar(0, 100, 0, "2026-11-01T12:00:00Z", "2026-11-10T12:00:00Z")],
  ["b", bar(140, 200, 1, "2026-11-12T12:00:00Z", "2026-11-20T12:00:00Z")],
  ["c", bar(60, 200, 2, "2026-11-05T12:00:00Z", "2026-11-20T12:00:00Z")],
]);

describe("timelineArrows", () => {
  it("draws a plain arrow when the waiting bar starts after the blocker", () => {
    const [arrow] = timelineArrows(bars, [{ id: "1", from: "a", to: "b" }]);
    expect(arrow?.conflict).toBe(false);
    expect(arrow?.d.startsWith("M 100 24")).toBe(true);
    expect(arrow?.d.endsWith("L 140 72")).toBe(true);
  });

  it("flags a waiting bar that starts before the blocker ends", () => {
    const [arrow] = timelineArrows(bars, [{ id: "2", from: "a", to: "c" }]);
    expect(arrow?.conflict).toBe(true);
    // It detours through the top of the waiting row.
    expect(arrow?.d).toContain(" 96 ");
  });

  it("skips links to bars that are not on screen", () => {
    expect(
      timelineArrows(bars, [
        { id: "3", from: "a", to: "missing" },
        { id: "4", from: "a", to: "a" },
      ]),
    ).toEqual([]);
  });
});
