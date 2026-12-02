import { describe, expect, it } from "vite-plus/test";
import { cascadeFollowingCycles, planCycles } from "./plan-cycles";

describe("planCycles", () => {
  it("creates the current cycle plus upcoming_count future cycles when none exist", () => {
    const result = planCycles(
      [],
      { cadence: "two_weeks", startWeekday: 1, upcomingCount: 2 },
      "2026-12-01", // Tuesday -> Monday is 2026-11-30
    );

    expect(result.toUpdate).toEqual([]);
    expect(result.toCreate).toEqual([
      { number: 1, startsOn: "2026-11-30", endsOn: "2026-12-14" },
      { number: 2, startsOn: "2026-12-14", endsOn: "2026-12-28" },
      { number: 3, startsOn: "2026-12-28", endsOn: "2027-01-11" },
    ]);
  });

  it("is idempotent when current and upcoming cycles already match settings", () => {
    const existing = [
      {
        id: "c1",
        number: 1,
        startsOn: "2026-11-30",
        endsOn: "2026-12-14",
        closedAt: null,
      },
      {
        id: "c2",
        number: 2,
        startsOn: "2026-12-14",
        endsOn: "2026-12-28",
        closedAt: null,
      },
      {
        id: "c3",
        number: 3,
        startsOn: "2026-12-28",
        endsOn: "2027-01-11",
        closedAt: null,
      },
    ];

    const result = planCycles(
      existing,
      { cadence: "two_weeks", startWeekday: 1, upcomingCount: 2 },
      "2026-12-05",
    );

    expect(result).toEqual({ toCreate: [], toUpdate: [] });
  });

  it("keeps the current cycle dates and reschedules future cycles in-place when cadence changes", () => {
    // Future cycles c2 and c3 may already hold planned tasks; keeping their IDs
    // and updating dates sequentially preserves task -> cycle assignments.
    const existing = [
      {
        id: "c1-current",
        number: 1,
        startsOn: "2026-11-30",
        endsOn: "2026-12-07",
        closedAt: null,
      },
      {
        id: "c2-with-tasks",
        number: 2,
        startsOn: "2026-12-07",
        endsOn: "2026-12-14",
        closedAt: null,
      },
      {
        id: "c3-with-tasks",
        number: 3,
        startsOn: "2026-12-14",
        endsOn: "2026-12-21",
        closedAt: null,
      },
    ];

    const result = planCycles(
      existing,
      { cadence: "two_weeks", startWeekday: 1, upcomingCount: 3 },
      "2026-12-03",
    );

    expect(result.toUpdate).toEqual([
      { id: "c2-with-tasks", startsOn: "2026-12-07", endsOn: "2026-12-21" },
      { id: "c3-with-tasks", startsOn: "2026-12-21", endsOn: "2027-01-04" },
    ]);
    expect(result.toCreate).toEqual([
      { number: 4, startsOn: "2027-01-04", endsOn: "2027-01-18" },
    ]);
  });

  it("continues numbering after closed cycles when recovering from an offline gap", () => {
    const existing = [
      {
        id: "c1-closed",
        number: 1,
        startsOn: "2026-10-01",
        endsOn: "2026-11-01",
        closedAt: new Date("2026-11-01T00:00:00Z"),
      },
    ];

    const result = planCycles(
      existing,
      { cadence: "month", startWeekday: 1, upcomingCount: 1 },
      "2026-12-15",
    );

    expect(result.toUpdate).toEqual([]);
    expect(result.toCreate).toEqual([
      { number: 2, startsOn: "2026-12-01", endsOn: "2027-01-01" },
      { number: 3, startsOn: "2027-01-01", endsOn: "2027-02-01" },
    ]);
  });

  it("preserves manually customized cycle dates and queues an extra active cycle when a cycle is marked off", () => {
    const existing = [
      {
        id: "c1-current",
        number: 1,
        startsOn: "2026-12-01",
        endsOn: "2026-12-20",
        isManual: true,
        isOff: false,
        closedAt: null,
      },
      {
        id: "c2-recess",
        number: 2,
        startsOn: "2026-12-20",
        endsOn: "2027-01-05",
        isManual: true,
        isOff: true,
        closedAt: null,
      },
      {
        id: "c3-active",
        number: 3,
        startsOn: "2027-01-05",
        endsOn: "2027-01-19",
        isManual: false,
        isOff: false,
        closedAt: null,
      },
    ];

    const result = planCycles(
      existing,
      { cadence: "two_weeks", startWeekday: 1, upcomingCount: 2 },
      "2026-12-10",
    );

    // c2-recess is off, so only 1 active upcoming cycle exists -> creates #4 right after c3
    expect(result.toUpdate).toEqual([]);
    expect(result.toCreate).toEqual([
      { number: 4, startsOn: "2027-01-19", endsOn: "2027-02-02" },
    ]);
  });

  it("cascades following cycles backward or forward while preserving custom durations on manual followers", () => {
    const followers = [
      {
        id: "c2-recess",
        number: 2,
        startsOn: "2026-12-14",
        endsOn: "2026-12-24", // 10-day manual recess
        isManual: true,
        isOff: true,
        closedAt: null,
      },
      {
        id: "c3-next",
        number: 3,
        startsOn: "2026-12-24",
        endsOn: "2027-01-07",
        isManual: false,
        isOff: false,
        closedAt: null,
      },
    ];

    // Cycle 1 shortened to end on 2026-12-11 -> c2 shifts to [12-11, 12-21) (still 10 days) and c3 shifts to [12-21, 01-04)
    const updates = cascadeFollowingCycles("2026-12-11", followers, {
      cadence: "two_weeks",
    });

    expect(updates).toEqual([
      { id: "c2-recess", startsOn: "2026-12-11", endsOn: "2026-12-21" },
      { id: "c3-next", startsOn: "2026-12-21", endsOn: "2027-01-04" },
    ]);
  });
});
