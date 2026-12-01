import { describe, expect, it } from "vite-plus/test";
import { milestoneState } from "./milestone-state";

const today = new Date(2026, 0, 10);

describe("milestoneState", () => {
  it("is completed when every task is done", () => {
    expect(
      milestoneState(
        {
          targetDate: "2026-01-01",
          progress: { total: 3, completed: 3 },
        },
        today,
      ),
    ).toBe("completed");
  });

  it("is overdue when the target date is in the past", () => {
    expect(
      milestoneState(
        {
          targetDate: "2026-01-01",
          progress: { total: 3, completed: 2 },
        },
        today,
      ),
    ).toBe("overdue");
  });

  it("is open when the target date is today or in the future", () => {
    expect(
      milestoneState(
        {
          targetDate: "2026-01-10",
          progress: { total: 3, completed: 2 },
        },
        today,
      ),
    ).toBe("open");
    expect(
      milestoneState(
        {
          targetDate: "2026-02-01",
          progress: { total: 3, completed: 2 },
        },
        today,
      ),
    ).toBe("open");
  });

  it("is open without a target date", () => {
    expect(
      milestoneState(
        {
          targetDate: null,
          progress: { total: 3, completed: 1 },
        },
        today,
      ),
    ).toBe("open");
  });

  it("is not completed without tasks", () => {
    expect(
      milestoneState(
        {
          targetDate: null,
          progress: { total: 0, completed: 0 },
        },
        today,
      ),
    ).toBe("open");
  });
});
