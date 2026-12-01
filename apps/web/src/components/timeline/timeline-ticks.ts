import {
  addDays,
  addMonths,
  addYears,
  eachDayOfInterval,
  format,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import {
  dateToX,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";

type FormatOptions = NonNullable<Parameters<typeof format>[2]>;
type Locale = FormatOptions["locale"];

export type TimelineTick = {
  date: Date;
  x: number;
  label: string;
};

function weekStarts(range: TimelineRange): Date[] {
  const starts: Date[] = [];
  let cursor = startOfWeek(range.start);
  while (cursor <= range.end) {
    if (cursor >= range.start) starts.push(cursor);
    cursor = addDays(cursor, 7);
  }
  return starts;
}

function monthStarts(range: TimelineRange): Date[] {
  const starts: Date[] = [];
  let cursor = startOfMonth(range.start);
  while (cursor <= range.end) {
    if (cursor >= range.start) starts.push(cursor);
    cursor = addMonths(cursor, 1);
  }
  return starts;
}

function yearStarts(range: TimelineRange): Date[] {
  const starts: Date[] = [];
  let cursor = startOfYear(range.start);
  while (cursor <= range.end) {
    if (cursor >= range.start) starts.push(cursor);
    cursor = addYears(cursor, 1);
  }
  return starts;
}

function toTicks(
  dates: Date[],
  range: TimelineRange,
  zoom: TimelineZoom,
  pattern: string,
  locale?: Locale,
): TimelineTick[] {
  return dates.map((date) => ({
    date,
    x: dateToX(date, range, zoom),
    label: format(date, pattern, locale ? { locale } : undefined),
  }));
}

export function buildTicks(
  range: TimelineRange,
  zoom: TimelineZoom,
  locale?: Locale,
): { major: TimelineTick[]; minor: TimelineTick[] } {
  if (zoom === "week") {
    return {
      major: toTicks(weekStarts(range), range, zoom, "MMM d", locale),
      minor: toTicks(
        eachDayOfInterval({ start: range.start, end: range.end }),
        range,
        zoom,
        "d",
        locale,
      ),
    };
  }

  if (zoom === "month") {
    return {
      major: toTicks(monthStarts(range), range, zoom, "MMM yyyy", locale),
      minor: toTicks(weekStarts(range), range, zoom, "d", locale),
    };
  }

  if (zoom === "quarter") {
    const months = monthStarts(range);
    const major = months.map((date, index) => ({
      date,
      x: dateToX(date, range, zoom),
      label: format(
        date,
        date.getMonth() === 0 || index === 0 ? "MMM yyyy" : "MMM",
        locale ? { locale } : undefined,
      ),
    }));
    return {
      major,
      minor: toTicks(weekStarts(range), range, zoom, "d", locale),
    };
  }

  return {
    major: toTicks(yearStarts(range), range, zoom, "yyyy", locale),
    minor: toTicks(monthStarts(range), range, zoom, "MMM", locale),
  };
}
