import { describe, expect, it } from "vite-plus/test";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { scheduledTasks } from "./scheduled-tasks";

type Board = Pick<ProjectWithTasks, "columns" | "plannedTasks">;

const task = (
  id: string,
  values: Partial<Task> & { milestoneId?: string | null },
) =>
  ({
    id,
    number: Number(id.replace(/\D/g, "")) || 0,
    startDate: null,
    dueDate: null,
    milestoneId: null,
    ...values,
  }) as Task;

const column = (slug: string, isFinal: boolean, tasks: Task[]) =>
  ({ id: slug, slug, isFinal, tasks }) as unknown as Board["columns"][number];

const board: Board = {
  columns: [
    column("todo", false, [
      task("t1", { dueDate: "2026-12-10T12:00:00Z", milestoneId: "m1" }),
      task("t2", {}),
    ]),
    column("in-progress", false, [
      task("t6", { dueDate: "2026-12-12T12:00:00Z", milestoneId: "m1" }),
    ]),
    column("done", true, [
      task("t3", { startDate: "2026-11-01T12:00:00Z", milestoneId: "m1" }),
    ]),
    column("canceled", true, [
      task("t4", { dueDate: "2026-11-20T12:00:00Z", milestoneId: "m2" }),
    ]),
  ],
  plannedTasks: [
    task("t5", {
      startDate: "2026-11-05T12:00:00Z",
      dueDate: "2026-11-25T12:00:00Z",
      milestoneId: "m1",
    }),
  ],
};

describe("scheduledTasks", () => {
  it("keeps dated tasks, earliest first, with their state", () => {
    expect(
      scheduledTasks(board).map(({ task, state }) => [task.id, state]),
    ).toEqual([
      ["t3", "done"],
      ["t5", "planned"],
      ["t4", "canceled"],
      ["t1", "open"],
      ["t6", "inProgress"],
    ]);
  });

  it("filters by milestone", () => {
    expect(scheduledTasks(board, "m1").map(({ task }) => task.id)).toEqual([
      "t3",
      "t5",
      "t1",
      "t6",
    ]);
  });
});
