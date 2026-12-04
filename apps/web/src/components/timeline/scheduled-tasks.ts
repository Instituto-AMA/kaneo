import { isCanceledColumn } from "@/components/milestones/canceled-column";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { parseDate } from "./parse-date";

type BoardSlice = Pick<ProjectWithTasks, "columns" | "plannedTasks">;

export type TaskTimelineState =
  | "planned"
  | "open"
  | "inProgress"
  | "done"
  | "canceled";

/** The column a task sits in, for its status icon; null in the backlog. */
export type TaskColumn = {
  slug: string;
  name: string;
  isFinal: boolean;
  icon: string | null;
};

export type ScheduledTask = {
  task: Task;
  start: Date | null;
  due: Date | null;
  state: TaskTimelineState;
  column: TaskColumn | null;
};

/**
 * The board's tasks that have a start or due date, earliest first, for the
 * timelines. Pass a milestone id to keep only that milestone's tasks.
 * Archived tasks stay out: they are not part of the work being planned.
 */
export function scheduledTasks(
  board: BoardSlice,
  milestoneId?: string,
): ScheduledTask[] {
  const list: ScheduledTask[] = [];
  const add = (
    task: Task,
    state: TaskTimelineState,
    column: TaskColumn | null,
  ) => {
    if (milestoneId !== undefined && task.milestoneId !== milestoneId) return;
    const start = parseDate(task.startDate);
    const due = parseDate(task.dueDate);
    if (!start && !due) return;
    list.push({ task, start, due, state, column });
  };

  for (const column of board.columns) {
    const state: TaskTimelineState = isCanceledColumn(column)
      ? "canceled"
      : column.isFinal || column.slug === "done"
        ? "done"
        : column.slug === "in-progress" ||
            column.slug === "in-review" ||
            column.slug === "active"
          ? "inProgress"
          : "open";
    const info: TaskColumn = {
      slug: column.slug,
      name: column.name,
      isFinal: Boolean(column.isFinal),
      icon: column.icon ?? null,
    };
    for (const task of column.tasks ?? []) add(task, state, info);
  }
  for (const task of board.plannedTasks) add(task, "planned", null);

  const firstDate = (item: ScheduledTask) =>
    (item.start ?? item.due)?.getTime() ?? 0;
  return list.sort(
    (left, right) =>
      firstDate(left) - firstDate(right) ||
      (left.task.number ?? 0) - (right.task.number ?? 0),
  );
}
