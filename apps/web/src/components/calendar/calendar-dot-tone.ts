import { isBefore, startOfToday } from "date-fns";

export type CalendarDotTone = "done" | "overdue" | "inProgress" | "scheduled";

type DotTaskLike = {
  status: string;
  dueDate?: string | null;
  scheduleEnd: Date;
};

export const CALENDAR_DOT_CLASSES: Record<CalendarDotTone, string> = {
  done: "bg-emerald-500 ring-1 ring-emerald-500/25",
  overdue: "bg-rose-500 ring-1 ring-rose-500/30",
  inProgress: "bg-blue-500 ring-1 ring-blue-500/25",
  scheduled: "bg-amber-500 ring-1 ring-amber-500/25",
};

const TONE_SORT_WEIGHT: Record<CalendarDotTone, number> = {
  overdue: 0,
  inProgress: 1,
  scheduled: 2,
  done: 3,
};

export function resolveCalendarDotTone(
  task: DotTaskLike,
  finalSlugs?: ReadonlySet<string>,
  today: Date = startOfToday(),
): CalendarDotTone {
  const isCompleted =
    finalSlugs?.has(task.status) ||
    task.status === "done" ||
    task.status === "completed";
  if (isCompleted) return "done";

  const due = task.dueDate ? new Date(task.dueDate) : task.scheduleEnd;
  if (!Number.isNaN(due.getTime()) && isBefore(due, today)) {
    return "overdue";
  }

  if (
    task.status === "in-progress" ||
    task.status === "in-review" ||
    task.status === "active"
  ) {
    return "inProgress";
  }

  return "scheduled";
}

export function sortDayTasksByUrgency<T extends DotTaskLike & { id: string }>(
  tasks: readonly T[],
  finalSlugs?: ReadonlySet<string>,
  today: Date = startOfToday(),
): T[] {
  return [...tasks].sort((left, right) => {
    const leftWeight =
      TONE_SORT_WEIGHT[resolveCalendarDotTone(left, finalSlugs, today)];
    const rightWeight =
      TONE_SORT_WEIGHT[resolveCalendarDotTone(right, finalSlugs, today)];
    if (leftWeight !== rightWeight) return leftWeight - rightWeight;
    return left.scheduleEnd.getTime() - right.scheduleEnd.getTime();
  });
}
