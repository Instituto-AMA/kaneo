import { describe, expect, it } from "vite-plus/test";
import { ARROW_GAP, dependencyPath, roundedPolyline } from "./dependency-path";

describe("dependencyPath", () => {
  it("curves once, level at both ends, to a bar that starts ahead", () => {
    const path = dependencyPath({ x: 100, y: 24 }, { x: 202, y: 72 }, 48);
    // The tip stops 2px short of the bar.
    expect(path.d).toBe("M 100 24 C 150 24 150 72 200 72");
    expect(path.mid).toEqual({ x: 150, y: 48 });
  });

  it("keeps a long curve from flattening into a straight slope", () => {
    const path = dependencyPath({ x: 0, y: 24 }, { x: 602, y: 72 }, 48);
    expect(path.d).toBe("M 0 24 C 96 24 504 72 600 72");
  });

  it("detours along the row gap when the next bar starts too early", () => {
    const path = dependencyPath({ x: 300, y: 24 }, { x: 202, y: 72 }, 48);
    expect(path.d.startsWith("M 300 24")).toBe(true);
    expect(path.d).toContain(`${300 + ARROW_GAP} 48`);
    expect(path.d).toContain(`${200 - ARROW_GAP} 48`);
    expect(path.d.endsWith("L 200 72")).toBe(true);
    expect(path.mid).toEqual({ x: 250, y: 48 });
  });

  it("detours when the bars touch, instead of a cramped curve", () => {
    const path = dependencyPath({ x: 100, y: 24 }, { x: 110, y: 72 }, 48);
    expect(path.d).toContain(" Q ");
    expect(path.mid.y).toBe(48);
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
    const d = roundedPolyline(
      [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
      ],
      5,
    );
    expect(d).toBe("M 0 0 L 15 0 Q 20 0 20 5 L 20 20");
  });

  it("returns an empty path for no points", () => {
    expect(roundedPolyline([])).toBe("");
  });
});
