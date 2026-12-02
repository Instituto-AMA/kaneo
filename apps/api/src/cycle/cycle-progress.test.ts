import { describe, expect, it } from "vite-plus/test";
import {
  EMPTY_CYCLE_PROGRESS,
  normalizeCycleProgressRow,
  summarizeCycleTaskStates,
  summarizeOutcomeRows,
} from "./cycle-progress";

describe("cycle-progress", () => {
  it("excludes canceled tasks from scope and distinguishes null estimate from 0", () => {
    const progress = summarizeCycleTaskStates([
      { points: 8, state: "completed" },
      { points: 0, state: "completed" }, // estimated as 0, NOT unestimated
      { points: null, state: "started" }, // unestimated
      { points: 5, state: "started" },
      { points: 3, state: "todo" },
      { points: 13, state: "canceled" }, // excluded from scope
      { points: null, state: "canceled" }, // canceled unestimated excluded from unestimatedCount
    ]);

    expect(progress).toEqual({
      scopePoints: 16,
      scopeCount: 5,
      startedPoints: 5,
      startedCount: 2,
      completedPoints: 8,
      completedCount: 2,
      canceledPoints: 13,
      canceledCount: 2,
      carriedOverPoints: 0,
      carriedOverCount: 0,
      unestimatedCount: 1,
    });
  });

  it("summarizes closed cycle outcome rows including carried over work", () => {
    const progress = summarizeOutcomeRows([
      { points: 5, outcome: "completed" },
      { points: 3, outcome: "carried_over" },
      { points: null, outcome: "carried_over" },
      { points: 8, outcome: "canceled" },
    ]);

    expect(progress).toEqual({
      scopePoints: 8,
      scopeCount: 3,
      startedPoints: 0,
      startedCount: 0,
      completedPoints: 5,
      completedCount: 1,
      canceledPoints: 8,
      canceledCount: 1,
      carriedOverPoints: 3,
      carriedOverCount: 2,
      unestimatedCount: 1,
    });
  });

  it("normalizes SQL aggregate strings/nulls into numbers", () => {
    expect(
      normalizeCycleProgressRow({
        cycleId: "c1",
        scopePoints: "21",
        scopeCount: "4",
        startedPoints: "8",
        startedCount: "1",
        completedPoints: "13",
        completedCount: "2",
        canceledPoints: null,
        canceledCount: 0,
        carriedOverPoints: "0",
        carriedOverCount: 0,
        unestimatedCount: "1",
      }),
    ).toEqual({
      ...EMPTY_CYCLE_PROGRESS,
      scopePoints: 21,
      scopeCount: 4,
      startedPoints: 8,
      startedCount: 1,
      completedPoints: 13,
      completedCount: 2,
      unestimatedCount: 1,
    });
  });
});
