import { describe, expect, it } from "vite-plus/test";
import {
  ARROW_GAP,
  dependencyPoints,
  roundedPolyline,
} from "./dependency-path";

describe("dependencyPoints", () => {
  it("bends once down to a bar that starts after the gap", () => {
    expect(dependencyPoints({ x: 100, y: 24 }, { x: 200, y: 72 }, 48)).toEqual([
      { x: 100, y: 24 },
      { x: 100 + ARROW_GAP, y: 24 },
      { x: 100 + ARROW_GAP, y: 72 },
      { x: 200, y: 72 },
    ]);
  });

  it("detours along the row gap when the next bar starts too early", () => {
    const points = dependencyPoints({ x: 300, y: 24 }, { x: 200, y: 72 }, 48);
    expect(points).toHaveLength(6);
    expect(points[2]).toEqual({ x: 300 + ARROW_GAP, y: 48 });
    expect(points[3]).toEqual({ x: 200 - ARROW_GAP, y: 48 });
    expect(points.at(-1)).toEqual({ x: 200, y: 72 });
  });
});

describe("roundedPolyline", () => {
  it("draws straight lines without bends", () => {
    expect(
      roundedPolyline([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ]),
    ).toBe("M 0 0 L 10 0");
  });

  it("rounds each bend with a curve", () => {
    const d = roundedPolyline([
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
    ]);
    expect(d).toBe("M 0 0 L 15 0 Q 20 0 20 5 L 20 20");
  });

  it("returns an empty path for no points", () => {
    expect(roundedPolyline([])).toBe("");
  });
});
