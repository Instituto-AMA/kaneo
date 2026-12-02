import { describe, expect, it } from "vite-plus/test";
import {
  buildBurnupGeometry,
  computeBreakdownPercent,
  niceYScale,
} from "./burnup-math";

describe("burnup-math", () => {
  it("computes clean integer Y scales including zero-scope fallback", () => {
    expect(niceYScale(0)).toEqual({ domainMax: 4, ticks: [0, 1, 2, 3, 4] });
    expect(niceYScale(18, 4)).toEqual({
      domainMax: 20,
      ticks: [0, 5, 10, 15, 20],
    });
    expect(niceYScale(34, 4)).toEqual({
      domainMax: 40,
      ticks: [0, 10, 20, 30, 40],
    });
  });

  it("builds SVG paths, ideal pace line, and today marker", () => {
    const geom = buildBurnupGeometry({
      days: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
      series: [
        {
          day: "2026-12-01",
          scopePoints: 20,
          scopeCount: 4,
          startedPoints: 5,
          completedPoints: 0,
          completedCount: 0,
          unestimatedCount: 0,
        },
        {
          day: "2026-12-02",
          scopePoints: 20,
          scopeCount: 4,
          startedPoints: 5,
          completedPoints: 8,
          completedCount: 2,
          unestimatedCount: 0,
        },
      ],
      today: "2026-12-02",
      targetScopePoints: 20,
      width: 400,
      height: 200,
      padding: { top: 10, right: 10, bottom: 20, left: 30 },
    });

    expect(geom.coords).toHaveLength(2);
    // Cumulative started sits higher on plot (smaller Y) than completed
    expect(geom.coords[1]!.startedY).toBeLessThan(geom.coords[1]!.completedY);
    expect(geom.coords[1]!.scopeY).toBeLessThanOrEqual(
      geom.coords[1]!.startedY,
    );
    expect(geom.todayIndex).toBe(1);
    expect(geom.todayX).not.toBeNull();
    expect(geom.completedAreaPath).toContain("Z");
  });

  it("computes breakdown completion percentage from points with task-count fallback", () => {
    expect(
      computeBreakdownPercent({
        completedPoints: 15,
        scopePoints: 20,
        completedCount: 1,
        scopeCount: 4,
      }),
    ).toBe(75);

    expect(
      computeBreakdownPercent({
        completedPoints: 0,
        scopePoints: 0,
        completedCount: 2,
        scopeCount: 4,
      }),
    ).toBe(50);

    expect(
      computeBreakdownPercent({
        completedPoints: 0,
        scopePoints: 0,
        completedCount: 0,
        scopeCount: 0,
      }),
    ).toBe(0);
  });
});
