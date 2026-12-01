import type { MilestoneProgress } from "./milestone-progress";

type MilestoneDates = {
  startDate: Date | null;
  targetDate: Date | null;
};

function earliest(dates: Date[]): Date | null {
  if (dates.length === 0) {
    return null;
  }

  return new Date(Math.min(...dates.map((date) => date.getTime())));
}

function latest(dates: Date[]): Date | null {
  if (dates.length === 0) {
    return null;
  }

  return new Date(Math.max(...dates.map((date) => date.getTime())));
}

export function deriveProjectRange(
  milestones: MilestoneDates[],
): MilestoneDates {
  const startDates = milestones
    .map((milestone) => milestone.startDate)
    .filter((date): date is Date => date !== null);
  const targetDates = milestones
    .map((milestone) => milestone.targetDate)
    .filter((date): date is Date => date !== null);

  // A milestone without a start date still bounds the project, so the range
  // falls back to the other date instead of leaving a gap.
  return {
    startDate: earliest(startDates) ?? earliest(targetDates),
    targetDate: latest(targetDates) ?? latest(startDates),
  };
}

export function sumProgress(items: MilestoneProgress[]): MilestoneProgress {
  return items.reduce<MilestoneProgress>(
    (total, item) => ({
      total: total.total + item.total,
      completed: total.completed + item.completed,
      planned: total.planned + item.planned,
      canceled: total.canceled + item.canceled,
    }),
    { total: 0, completed: 0, planned: 0, canceled: 0 },
  );
}
