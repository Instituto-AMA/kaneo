import { describe, expect, it } from "vite-plus/test";
import { buildTimelineRange } from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress } from "@/types/milestone";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { placeBars, taskBarKey, timelineRows } from "./timeline-rows";

const milestone = (id: string, start: string, end: string) =>
  ({
    id,
    name: id,
    startDate: start,
    targetDate: end,
    checkpoints: [],
    blockedBy: [],
    progress: { total: 0, completed: 0, planned: 0, canceled: 0 },
  }) as unknown as MilestoneWithProgress;

const board = {
  columns: [
    {
      id: "todo",
      slug: "todo",
      name: "Todo",
      isFinal: false,
      icon: null,
      tasks: [
        {
          id: "t1",
          number: 1,
          milestoneId: "m1",
          startDate: "2026-11-02T12:00:00Z",
          dueDate: "2026-11-04T12:00:00Z",
        } as Task,
      ],
    },
  ],
  plannedTasks: [],
} as unknown as Pick<ProjectWithTasks, "columns" | "plannedTasks">;

const milestones = [
  milestone("m1", "2026-11-01T12:00:00Z", "2026-11-10T12:00:00Z"),
  milestone("m2", "2026-11-12T12:00:00Z", "2026-11-20T12:00:00Z"),
];

describe("timeline rows", () => {
  it("lists tasks under an expanded milestone, marking the last one", () => {
    const rows = timelineRows(milestones, new Set(["m1"]), board);
    expect(rows.map((row) => row.kind)).toEqual([
      "milestone",
      "task",
      "milestone",
    ]);
    expect(rows[1]).toMatchObject({ last: true });
  });

  it("shows an empty row for an expanded milestone without dated tasks", () => {
    const rows = timelineRows(milestones, new Set(["m2"]), board);
    expect(rows.map((row) => row.kind)).toEqual([
      "milestone",
      "milestone",
      "noTasks",
    ]);
  });

  it("places bars at their row's height", () => {
    const range = buildTimelineRange(
      [new Date("2026-11-01T12:00:00Z")],
      "month",
    );
    const bars = placeBars(
      timelineRows(milestones, new Set(["m1"]), board),
      range,
      "month",
    );
    expect(bars.get("m1")?.centerY).toBe(24);
    expect(bars.get(taskBarKey("t1"))?.centerY).toBe(48 + 16);
    expect(bars.get("m2")?.rowTop).toBe(48 + 32);
  });
});
