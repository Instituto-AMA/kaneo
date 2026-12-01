import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";

export type TimelineZoom = "week" | "month" | "quarter" | "year";

export const PIXELS_PER_DAY: Record<TimelineZoom, number> = {
  week: 40,
  month: 14,
  quarter: 5,
  year: 1.6,
};

export type TimelineRange = {
  start: Date;
  end: Date;
  days: number;
};

const PADDING_DAYS: Record<TimelineZoom, number> = {
  week: 7,
  month: 14,
  quarter: 31,
  year: 62,
};

export function buildTimelineRange(
  dates: Date[],
  zoom: TimelineZoom,
  today: Date = new Date(),
): TimelineRange {
  const candidates = [...dates, today].filter(
    (date) => !Number.isNaN(date.getTime()),
  );
  if (candidates.length === 0) return buildTimelineRange([], zoom, new Date());
  const earliest = candidates.reduce(
    (minimum, date) => (date < minimum ? date : minimum),
    candidates[0],
  );
  const latest = candidates.reduce(
    (maximum, date) => (date > maximum ? date : maximum),
    candidates[0],
  );

  const padding = PADDING_DAYS[zoom];
  const start = startOfDay(subDays(startOfMonth(earliest), padding));
  const end = startOfDay(addDays(endOfMonth(latest), padding));
  const days = differenceInCalendarDays(end, start) + 1;

  return { start, end, days };
}

export function dateToX(
  date: Date,
  range: TimelineRange,
  zoom: TimelineZoom,
): number {
  return (
    differenceInCalendarDays(startOfDay(date), range.start) *
    PIXELS_PER_DAY[zoom]
  );
}

export function xToDate(
  x: number,
  range: TimelineRange,
  zoom: TimelineZoom,
): Date {
  return addDays(range.start, Math.round(x / PIXELS_PER_DAY[zoom]));
}

export function timelineWidth(
  range: TimelineRange,
  zoom: TimelineZoom,
): number {
  return range.days * PIXELS_PER_DAY[zoom];
}
