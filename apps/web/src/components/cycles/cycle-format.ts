import { i18n } from "@/lib/i18n";
import type { CycleCadence, CycleWithProgress } from "@/types/cycle";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function parseCalendarDate(iso: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return { year: 1970, month: 1, day: 1 };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function addIsoDays(iso: string, days: number): string {
  const { year, month, day } = parseCalendarDate(iso);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function diffIsoDays(fromIso: string, toIso: string): number {
  const a = parseCalendarDate(fromIso);
  const b = parseCalendarDate(toIso);
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      86_400_000,
  );
}

export function formatIsoDateShort(iso: string, locale?: string): string {
  const { year, month, day } = parseCalendarDate(iso);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const resolved = locale || i18n.resolvedLanguage || i18n.language || "en-US";
  return new Intl.DateTimeFormat(resolved, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

export function formatIsoDateMedium(iso: string, locale?: string): string {
  const { year, month, day } = parseCalendarDate(iso);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const resolved = locale || i18n.resolvedLanguage || i18n.language || "en-US";
  return new Intl.DateTimeFormat(resolved, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

export function isoToLocalDate(iso: string): Date {
  const { year, month, day } = parseCalendarDate(iso);
  return new Date(year, month - 1, day);
}

export function localDateToIso(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatCycleDateRange(
  startsOn: string,
  endsOn: string,
  locale?: string,
): string {
  const inclusiveEnd = addIsoDays(endsOn, -1);
  return `${formatIsoDateShort(startsOn, locale)} – ${formatIsoDateShort(inclusiveEnd, locale)}`;
}

export function exclusiveEndsOnToInclusive(endsOn: string): string {
  return addIsoDays(endsOn, -1);
}

export function inclusiveEndToExclusiveEndsOn(inclusiveEnd: string): string {
  return addIsoDays(inclusiveEnd, 1);
}

export function formatCycleTitle(
  cycle: { number: number; name: string | null },
  fallbackLabel: (num: number) => string,
): string {
  const custom = cycle.name?.trim();
  return custom ? custom : fallbackLabel(cycle.number);
}

export function partitionProjectCycles(cycles: CycleWithProgress[]): {
  current: CycleWithProgress | null;
  upcoming: CycleWithProgress[];
  closed: CycleWithProgress[];
} {
  const current = cycles.find((cycle) => cycle.status === "current") ?? null;
  const upcoming = cycles
    .filter((cycle) => cycle.status === "upcoming")
    .sort((a, b) => a.number - b.number);
  const closed = cycles
    .filter((cycle) => cycle.status === "closed")
    .sort((a, b) => b.number - a.number);

  return { current, upcoming, closed };
}

export function partitionAssignableCycles(cycles: CycleWithProgress[]): {
  current: CycleWithProgress | null;
  upcoming: CycleWithProgress[];
} {
  const { current, upcoming } = partitionProjectCycles(cycles);
  return {
    current: current && !current.isOff ? current : null,
    upcoming: upcoming.filter((cycle) => !cycle.isOff),
  };
}

function daysInCalendarMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function advanceRange(
  cadence: CycleCadence,
  startsOn: string,
): { startsOn: string; endsOn: string } {
  if (cadence === "week") {
    return { startsOn, endsOn: addIsoDays(startsOn, 7) };
  }
  if (cadence === "two_weeks") {
    return { startsOn, endsOn: addIsoDays(startsOn, 14) };
  }
  const { year, month, day } = parseCalendarDate(startsOn);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextDay = Math.min(day, daysInCalendarMonth(nextYear, nextMonth));
  return {
    startsOn,
    endsOn: `${String(nextYear).padStart(4, "0")}-${pad2(nextMonth)}-${pad2(nextDay)}`,
  };
}

export function previewCycleRanges(
  settings: {
    cadence: CycleCadence;
    startWeekday: number;
    timeZone: string;
  },
  todayIso?: string,
  count = 3,
): { startsOn: string; endsOn: string }[] {
  const today =
    todayIso ??
    (() => {
      try {
        const parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: settings.timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).formatToParts(new Date());
        const y = parts.find((p) => p.type === "year")?.value;
        const m = parts.find((p) => p.type === "month")?.value;
        const d = parts.find((p) => p.type === "day")?.value;
        return y && m && d
          ? `${y}-${m}-${d}`
          : new Date().toISOString().slice(0, 10);
      } catch {
        return new Date().toISOString().slice(0, 10);
      }
    })();

  const { year, month, day } = parseCalendarDate(today);
  let cursor: string;
  if (settings.cadence === "month") {
    cursor = `${String(year).padStart(4, "0")}-${pad2(month)}-01`;
  } else {
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const daysBack = (weekday - settings.startWeekday + 7) % 7;
    cursor = addIsoDays(today, -daysBack);
  }

  const ranges: { startsOn: string; endsOn: string }[] = [];
  for (let i = 0; i < count; i += 1) {
    const next = advanceRange(settings.cadence, cursor);
    ranges.push(next);
    cursor = next.endsOn;
  }
  return ranges;
}
