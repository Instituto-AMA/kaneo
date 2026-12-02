import { describe, expect, it } from "vite-plus/test";
import type { CycleProgress, CycleWithProgress } from "@/types/cycle";
import {
  addIsoDays,
  diffIsoDays,
  exclusiveEndsOnToInclusive,
  formatCycleDateRange,
  formatCycleTitle,
  inclusiveEndToExclusiveEndsOn,
  partitionAssignableCycles,
  partitionProjectCycles,
  previewCycleRanges,
} from "./cycle-format";

const EMPTY_PROGRESS: CycleProgress = {
  scopePoints: 0,
  scopeCount: 0,
  startedPoints: 0,
  startedCount: 0,
  completedPoints: 0,
  completedCount: 0,
  canceledPoints: 0,
  canceledCount: 0,
  carriedOverPoints: 0,
  carriedOverCount: 0,
  unestimatedCount: 0,
};

function makeCycle(
  number: number,
  status: "current" | "upcoming" | "closed",
  name: string | null = null,
  isOff = false,
): CycleWithProgress {
  return {
    id: `c-${number}`,
    projectId: "p1",
    number,
    name,
    description: null,
    startsOn: "2026-12-01",
    endsOn: "2026-12-15",
    isManual: false,
    isOff,
    closedAt: status === "closed" ? "2026-12-15T00:00:00.000Z" : null,
    createdAt: "2026-12-01T00:00:00.000Z",
    status,
    progress: { ...EMPTY_PROGRESS },
  };
}

describe("cycle-format", () => {
  it("converts exclusive end dates to inclusive labels without timezone drift", () => {
    expect(addIsoDays("2026-12-15", -1)).toBe("2026-12-14");
    expect(exclusiveEndsOnToInclusive("2026-12-15")).toBe("2026-12-14");
    expect(inclusiveEndToExclusiveEndsOn("2026-12-14")).toBe("2026-12-15");
    expect(diffIsoDays("2026-12-01", "2026-12-15")).toBe(14);
    expect(formatCycleDateRange("2026-12-01", "2026-12-15", "en-US")).toBe(
      "Dec 1 – Dec 14",
    );
  });

  it("skips off cycles when partitioning assignable cycles", () => {
    const assignable = partitionAssignableCycles([
      makeCycle(1, "current", "Recess", true),
      makeCycle(2, "upcoming", "Holiday", true),
      makeCycle(3, "upcoming", "Sprint 3", false),
    ]);
    expect(assignable.current).toBeNull();
    expect(assignable.upcoming.map((c) => c.number)).toEqual([3]);
  });

  it("partitions current, upcoming (asc), and closed (desc) cycles", () => {
    const partitioned = partitionProjectCycles([
      makeCycle(1, "closed"),
      makeCycle(2, "closed", "Sprint 2"),
      makeCycle(3, "current"),
      makeCycle(5, "upcoming"),
      makeCycle(4, "upcoming"),
    ]);

    expect(partitioned.current?.number).toBe(3);
    expect(partitioned.upcoming.map((c) => c.number)).toEqual([4, 5]);
    expect(partitioned.closed.map((c) => c.number)).toEqual([2, 1]);
    expect(formatCycleTitle(partitioned.closed[0]!, (n) => `Cycle ${n}`)).toBe(
      "Sprint 2",
    );
    expect(formatCycleTitle(partitioned.current!, (n) => `Cycle ${n}`)).toBe(
      "Cycle 3",
    );
  });

  it("previews the next three cycles from settings", () => {
    const ranges = previewCycleRanges(
      {
        cadence: "two_weeks",
        startWeekday: 1,
        timeZone: "America/Sao_Paulo",
      },
      "2026-12-01",
      3,
    );

    expect(ranges).toEqual([
      { startsOn: "2026-11-30", endsOn: "2026-12-14" },
      { startsOn: "2026-12-14", endsOn: "2026-12-28" },
      { startsOn: "2026-12-28", endsOn: "2027-01-11" },
    ]);
  });
});
