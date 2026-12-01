import { describe, expect, it } from "vite-plus/test";
import type Task from "@/types/task";
import { milestoneBoardTasks } from "./milestone-board-tasks";

const task = (id: string, milestoneId: string | null, position = 0) =>
  ({ id, milestoneId, position, number: 1 }) as Task;

const board = {
  columns: [{ tasks: [task("a", "m1", 2), task("b", "m2")] }],
  plannedTasks: [task("c", "m1", 1)],
  archivedTasks: [task("d", "m1", 3)],
} as unknown as Parameters<typeof milestoneBoardTasks>[0];

describe("milestoneBoardTasks", () => {
  it("collects a milestone's tasks from every part of the board, in order", () => {
    expect(milestoneBoardTasks(board, "m1").map((t) => t.id)).toEqual([
      "c",
      "a",
      "d",
    ]);
  });

  it("is empty without a board or a milestone", () => {
    expect(milestoneBoardTasks(undefined, "m1")).toEqual([]);
    expect(milestoneBoardTasks(board, null)).toEqual([]);
  });
});
