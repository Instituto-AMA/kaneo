import type { CycleCadence } from "../database/schema";

export type CycleCalendarSettings = {
  cadence: CycleCadence;
  startWeekday: number;
};

export type CycleDateRange = {
  startsOn: string;
  endsOn: string;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseIsoDate(iso: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${iso}`);
  }
  return { year, month, day };
}

export function formatIsoDate(
  year: number,
  month: number,
  day: number,
): string {
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(iso: string, days: number): string {
  const { year, month, day } = parseIsoDate(iso);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return formatIsoDate(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

export function diffDays(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.trim() !== timeZone) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function todayIn(timeZone: string, now: Date = new Date()): string {
  const resolvedZone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: resolvedZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    return now.toISOString().slice(0, 10);
  }

  return `${year}-${month}-${day}`;
}

export function currentCycleStart(
  settings: CycleCalendarSettings,
  today: string,
): string {
  const { year, month, day } = parseIsoDate(today);

  if (settings.cadence === "month") {
    return formatIsoDate(year, month, 1);
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = utcDate.getUTCDay();
  const daysBack = (weekday - settings.startWeekday + 7) % 7;

  return addDays(today, -daysBack);
}

export function nextRange(
  cadence: CycleCadence,
  startsOn: string,
): CycleDateRange {
  const { year, month, day } = parseIsoDate(startsOn);

  if (cadence === "week") {
    return { startsOn, endsOn: addDays(startsOn, 7) };
  }

  if (cadence === "two_weeks") {
    return { startsOn, endsOn: addDays(startsOn, 14) };
  }

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextDay = Math.min(day, daysInMonth(nextYear, nextMonth));

  return {
    startsOn,
    endsOn: formatIsoDate(nextYear, nextMonth, nextDay),
  };
}
