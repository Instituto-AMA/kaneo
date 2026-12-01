import { describe, expect, it } from "vite-plus/test";
import type Task from "@/types/task";
import { groupTasksByMilestone } from "./group-tasks-by-milestone";

function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    title: `Task ${overrides.id}`,
    number: 1,
    description: null,
    status: "planned",
    priority: null,
    milestoneId: null,
    startDate: null,
    dueDate: null,
    position: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    userId: null,
    assigneeId: null,
    assigneeName: null,
    projectId: "project-1",
    ...overrides,
  } as Task;
}

describe("groupTasksByMilestone", () => {
  it("groups tasks by milestone id", () => {
    const grouped = groupTasksByMilestone([
      makeTask({ id: "a", milestoneId: "m1", number: 1 }),
      makeTask({ id: "b", milestoneId: "m2", number: 2 }),
      makeTask({ id: "c", milestoneId: "m1", number: 3 }),
    ]);

    expect(grouped.get("m1")?.map((task) => task.id)).toEqual(["a", "c"]);
    expect(grouped.get("m2")?.map((task) => task.id)).toEqual(["b"]);
  });

  it("keeps the tasks without a milestone in the null bucket", () => {
    const grouped = groupTasksByMilestone([
      makeTask({ id: "a", milestoneId: null }),
      makeTask({ id: "b", milestoneId: "m1" }),
    ]);

    expect(grouped.get(null)?.map((task) => task.id)).toEqual(["a"]);
    expect(grouped.get("m1")?.map((task) => task.id)).toEqual(["b"]);
  });

  it("sorts each bucket by position and then by number", () => {
    const grouped = groupTasksByMilestone([
      makeTask({ id: "a", milestoneId: "m1", position: 2, number: 1 }),
      makeTask({ id: "b", milestoneId: "m1", position: 1, number: 9 }),
      makeTask({ id: "c", milestoneId: "m1", position: 1, number: 3 }),
    ]);

    expect(grouped.get("m1")?.map((task) => task.id)).toEqual(["c", "b", "a"]);
  });

  it("returns an empty map for an empty task list", () => {
    expect(groupTasksByMilestone([]).size).toBe(0);
  });
});
