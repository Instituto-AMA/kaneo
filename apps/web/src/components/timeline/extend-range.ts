import { addDays, differenceInCalendarDays, subDays } from "date-fns";
import type { TimelineRange, TimelineZoom } from "./timeline-scale";

/** Days added at a time when the timeline grows past one of its edges. */
export const GROW_DAYS: Record<TimelineZoom, number> = {
  week: 28,
  month: 61,
  quarter: 122,
  year: 365,
};

/** Range moved `before` days earlier and `after` days later. */
export function extendRange(
  range: TimelineRange,
  before: number,
  after: number,
): TimelineRange {
  if (before === 0 && after === 0) return range;
  const start = subDays(range.start, before);
  const end = addDays(range.end, after);
  return { start, end, days: differenceInCalendarDays(end, start) + 1 };
}
