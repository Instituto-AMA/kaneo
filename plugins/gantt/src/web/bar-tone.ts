import { isBefore, startOfToday } from "date-fns";

export type GanttBarTone =
  | "done"
  | "overdue"
  | "inProgress"
  | "planned"
  | "open";

export const GANTT_BAR_STYLES: Record<
  GanttBarTone,
  { bar: string; accent: string; dot: string }
> = {
  done: {
    bar: "gantt:border-emerald-500/45 gantt:bg-emerald-500/14 gantt:hover:border-emerald-500/70 gantt:hover:bg-emerald-500/22",
    accent: "gantt:bg-emerald-500",
    dot: "gantt:bg-emerald-500",
  },
  overdue: {
    bar: "gantt:border-rose-500/45 gantt:bg-rose-500/14 gantt:hover:border-rose-500/70 gantt:hover:bg-rose-500/22",
    accent: "gantt:bg-rose-500",
    dot: "gantt:bg-rose-500",
  },
  inProgress: {
    bar: "gantt:border-blue-500/45 gantt:bg-blue-500/14 gantt:hover:border-blue-500/70 gantt:hover:bg-blue-500/22",
    accent: "gantt:bg-blue-500",
    dot: "gantt:bg-blue-500",
  },
  planned: {
    bar: "gantt:border-slate-500/35 gantt:bg-slate-500/10 gantt:hover:border-slate-500/55 gantt:hover:bg-slate-500/18",
    accent: "gantt:bg-slate-400",
    dot: "gantt:bg-slate-400",
  },
  open: {
    bar: "gantt:border-primary/40 gantt:bg-primary/12 gantt:hover:border-primary/65 gantt:hover:bg-primary/20",
    accent: "gantt:bg-primary",
    dot: "gantt:bg-primary",
  },
};

export function resolveGanttBarTone(
  status: string,
  scheduleEnd: Date,
  isFinalColumn = false,
): GanttBarTone {
  if (isFinalColumn || status === "done" || status === "completed") {
    return "done";
  }
  if (isBefore(scheduleEnd, startOfToday())) {
    return "overdue";
  }
  if (
    status === "in-progress" ||
    status === "in-review" ||
    status === "active"
  ) {
    return "inProgress";
  }
  if (status === "planned") {
    return "planned";
  }
  return "open";
}
