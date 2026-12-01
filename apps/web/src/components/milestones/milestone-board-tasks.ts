import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { groupTasksByMilestone } from "./group-tasks-by-milestone";

/**
 * A milestone's tasks from a project board, in board order: active, backlog
 * and archived alike, as the milestone list shows them.
 */
export function milestoneBoardTasks(
  board:
    | Pick<ProjectWithTasks, "columns" | "plannedTasks" | "archivedTasks">
    | undefined,
  milestoneId: string | null,
): Task[] {
  if (!board || !milestoneId) return [];
  const tasks: Task[] = [
    ...board.columns.flatMap((column) => column.tasks ?? []),
    ...(board.plannedTasks ?? []),
    ...(board.archivedTasks ?? []),
  ];
  return groupTasksByMilestone(tasks).get(milestoneId) ?? [];
}
