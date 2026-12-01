import {
  addDays,
  addMonths,
  addYears,
  eachDayOfInterval,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import {
  dateToX,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";
import { formatDate } from "@/lib/format";

const DAY: Intl.DateTimeFormatOptions = { day: "numeric" };
const MONTH: Intl.DateTimeFormatOptions = { month: "short" };
const MONTH_DAY: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
};
const MONTH_YEAR: Intl.DateTimeFormatOptions = {
  month: "short",
  year: "numeric",
};
const YEAR: Intl.DateTimeFormatOptions = { year: "numeric" };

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
  options: Intl.DateTimeFormatOptions,
  locale?: string,
): TimelineTick[] {
  return dates.map((date) => ({
    date,
    x: dateToX(date, range, zoom),
    label: formatDate(date, options, locale),
  }));
}

export function buildTicks(
  range: TimelineRange,
  zoom: TimelineZoom,
  /** BCP 47 locale; the app's language when omitted. */
  locale?: string,
): { major: TimelineTick[]; minor: TimelineTick[] } {
  if (zoom === "week") {
    return {
      major: toTicks(weekStarts(range), range, zoom, MONTH_DAY, locale),
      minor: toTicks(
        eachDayOfInterval({ start: range.start, end: range.end }),
        range,
        zoom,
        DAY,
        locale,
      ),
    };
  }

  if (zoom === "month") {
    return {
      major: toTicks(monthStarts(range), range, zoom, MONTH_YEAR, locale),
      minor: toTicks(weekStarts(range), range, zoom, DAY, locale),
    };
  }

  if (zoom === "quarter") {
    const months = monthStarts(range);
    const major = months.map((date, index) => ({
      date,
      x: dateToX(date, range, zoom),
      label: formatDate(
        date,
        date.getMonth() === 0 || index === 0 ? MONTH_YEAR : MONTH,
        locale,
      ),
    }));
    return {
      major,
      minor: toTicks(weekStarts(range), range, zoom, DAY, locale),
    };
  }

  return {
    major: toTicks(yearStarts(range), range, zoom, YEAR, locale),
    minor: toTicks(monthStarts(range), range, zoom, MONTH, locale),
  };
}
