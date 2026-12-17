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
  // Every milestone date (start or target) bounds the project so single-date
  // milestones never invert or fall outside the derived project range.
  const allDates = milestones
    .flatMap((milestone) => [milestone.startDate, milestone.targetDate])
    .filter((date): date is Date => date !== null);

  return {
    startDate: earliest(allDates),
    targetDate: latest(allDates),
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
