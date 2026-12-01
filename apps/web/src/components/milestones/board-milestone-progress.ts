import type { MilestoneProgress } from "@/types/milestone";
import type { ProjectWithTasks } from "@/types/project";
import { isCanceledColumn } from "./canceled-column";

type BoardSlice = Pick<
  ProjectWithTasks,
  "columns" | "plannedTasks" | "archivedTasks"
>;

type TaskKind = "completed" | "planned" | "open" | "canceled";

/**
 * Counts each milestone's tasks from the live board, using the same rules as
 * the API: a task in a final column or archived is completed, a planned task
 * sits in the backlog, and a task in a canceled final column leaves the total.
 * The board is already patched by realtime events, so progress derived here
 * follows other people's edits without a refetch.
 */
export function boardMilestoneProgress(
  board: BoardSlice,
): Map<string, MilestoneProgress> {
  const progress = new Map<string, MilestoneProgress>();
  const count = (milestoneId: string | null | undefined, kind: TaskKind) => {
    if (!milestoneId) return;
    const entry = progress.get(milestoneId) ?? {
      total: 0,
      completed: 0,
      planned: 0,
      canceled: 0,
    };
    if (kind === "canceled") {
      entry.canceled += 1;
    } else {
      entry.total += 1;
      if (kind === "completed") entry.completed += 1;
      if (kind === "planned") entry.planned += 1;
    }
    progress.set(milestoneId, entry);
  };

  for (const column of board.columns) {
    const kind: TaskKind = isCanceledColumn(column)
      ? "canceled"
      : column.isFinal || column.slug === "done"
        ? "completed"
        : "open";
    for (const task of column.tasks ?? []) count(task.milestoneId, kind);
  }
  for (const task of board.plannedTasks) count(task.milestoneId, "planned");
  for (const task of board.archivedTasks) count(task.milestoneId, "completed");

  return progress;
}
