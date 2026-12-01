import { describe, expect, it } from "vite-plus/test";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { boardMilestoneProgress } from "./board-milestone-progress";

type Board = Pick<
  ProjectWithTasks,
  "columns" | "plannedTasks" | "archivedTasks"
>;

const task = (id: string, milestoneId: string | null) =>
  ({ id, milestoneId }) as Task;

const column = (slug: string, isFinal: boolean, tasks: Task[]) =>
  ({ id: slug, slug, isFinal, tasks }) as unknown as Board["columns"][number];

describe("boardMilestoneProgress", () => {
  it("counts completed, backlog and canceled tasks, leaving canceled ones out of the total", () => {
    const progress = boardMilestoneProgress({
      columns: [
        column("in-progress", false, [task("a", "m1"), task("b", "m2")]),
        column("shipped", true, [task("c", "m1")]),
        column("done", false, [task("d", "m1")]),
        column("canceled-2", true, [task("h", "m1")]),
      ],
      plannedTasks: [task("e", "m1"), task("f", null)],
      archivedTasks: [task("g", "m2")],
    });

    expect(progress.get("m1")).toEqual({
      total: 4,
      completed: 2,
      planned: 1,
      canceled: 1,
    });
    expect(progress.get("m2")).toEqual({
      total: 2,
      completed: 1,
      planned: 0,
      canceled: 0,
    });
    expect(progress.has("null")).toBe(false);
    expect(progress.size).toBe(2);
  });

  it("returns an empty map for a board without milestone tasks", () => {
    expect(
      boardMilestoneProgress({
        columns: [column("todo", false, [task("a", null)])],
        plannedTasks: [],
        archivedTasks: [],
      }).size,
    ).toBe(0);
  });
});
