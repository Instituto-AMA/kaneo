import { startOfDay } from "date-fns";
import { parseDate } from "./parse-date";

export type MilestoneState = "completed" | "overdue" | "open";

export function milestoneState(
  m: {
    targetDate: string | null;
    progress: { total: number; completed: number };
  },
  today: Date = new Date(),
): MilestoneState {
  const { total, completed } = m.progress;
  if (total > 0 && completed === total) return "completed";

  const target = parseDate(m.targetDate);
  if (target && startOfDay(target) < startOfDay(today)) return "overdue";

  return "open";
}
