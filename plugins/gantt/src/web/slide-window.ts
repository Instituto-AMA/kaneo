import { addDays, differenceInCalendarDays } from "date-fns";
import type { GanttTimeline } from "./timeline.js";

/** Days the window moves when panning reaches one of its edges. */
export const SLIDE_DAYS = 28;

/**
 * Where the window starts after sliding toward `direction`, kept within the
 * span the tasks allow, and how many days it moved (0 at the limit).
 */
export function slideWindow(
  timeline: Pick<GanttTimeline, "rangeStart" | "minimumStart" | "maximumStart">,
  direction: -1 | 1,
): { start: Date; days: number } {
  const wanted = addDays(timeline.rangeStart, direction * SLIDE_DAYS);
  const start =
    wanted < timeline.minimumStart
      ? timeline.minimumStart
      : wanted > timeline.maximumStart
        ? timeline.maximumStart
        : wanted;
  return { start, days: differenceInCalendarDays(start, timeline.rangeStart) };
}
