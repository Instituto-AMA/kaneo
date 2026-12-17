import { describe, expect, it } from "vite-plus/test";
import { deriveProjectRange, sumProgress } from "./derive-project-range";

const date = (value: string) => new Date(value);

describe("deriveProjectRange", () => {
  it("returns null dates when no milestone has one", () => {
    expect(deriveProjectRange([])).toEqual({
      startDate: null,
      targetDate: null,
    });
  });

  it("uses the earliest target date as the start when no milestone has a start", () => {
    expect(
      deriveProjectRange([
        { startDate: null, targetDate: date("2026-03-01T00:00:00.000Z") },
        { startDate: null, targetDate: date("2026-01-15T00:00:00.000Z") },
      ]),
    ).toEqual({
      startDate: date("2026-01-15T00:00:00.000Z"),
      targetDate: date("2026-03-01T00:00:00.000Z"),
    });
  });

  it("takes the earliest start and the latest target across milestones", () => {
    expect(
      deriveProjectRange([
        {
          startDate: date("2026-02-01T00:00:00.000Z"),
          targetDate: date("2026-04-01T00:00:00.000Z"),
        },
        {
          startDate: date("2026-01-01T00:00:00.000Z"),
          targetDate: date("2026-05-01T00:00:00.000Z"),
        },
      ]),
    ).toEqual({
      startDate: date("2026-01-01T00:00:00.000Z"),
      targetDate: date("2026-05-01T00:00:00.000Z"),
    });
  });

  it("falls back to the latest start when no milestone has a target", () => {
    expect(
      deriveProjectRange([
        { startDate: date("2026-01-01T00:00:00.000Z"), targetDate: null },
        { startDate: date("2026-03-01T00:00:00.000Z"), targetDate: null },
      ]),
    ).toEqual({
      startDate: date("2026-01-01T00:00:00.000Z"),
      targetDate: date("2026-03-01T00:00:00.000Z"),
    });
  });

  it("never produces an inverted range when single-date milestones mix start and target dates", () => {
    expect(
      deriveProjectRange([
        { startDate: date("2026-05-01T12:00:00.000Z"), targetDate: null },
        { startDate: null, targetDate: date("2026-04-01T12:00:00.000Z") },
      ]),
    ).toEqual({
      startDate: date("2026-04-01T12:00:00.000Z"),
      targetDate: date("2026-05-01T12:00:00.000Z"),
    });
  });
});

describe("sumProgress", () => {
  it("adds the counts of every item", () => {
    expect(
      sumProgress([
        { total: 3, completed: 1, planned: 1, canceled: 0 },
        { total: 4, completed: 2, planned: 3, canceled: 2 },
      ]),
    ).toEqual({ total: 7, completed: 3, planned: 4, canceled: 2 });
  });

  it("returns zeroed progress for an empty list", () => {
    expect(sumProgress([])).toEqual({
      total: 0,
      completed: 0,
      planned: 0,
      canceled: 0,
    });
  });
});
