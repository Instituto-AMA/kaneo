import {
  differenceInCalendarDays,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isWeekend,
  startOfDay,
} from "date-fns";
import { type JSX, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { SchedulableTask } from "@/lib/task-schedule";
import {
  CALENDAR_DOT_CLASSES,
  resolveCalendarDotTone,
  sortDayTasksByUrgency,
} from "./calendar-dot-tone";
import type { CalendarTask } from "./calendar-task-bar";

type GridTask = CalendarTask & Partial<SchedulableTask>;

const MAX_VISIBLE_DOTS = 14;

type MonthGridProps = {
  weeks: Date[][];
  tasks: GridTask[];
  visibleMonth: Date;
  selectedDay?: Date | null;
  finalSlugs?: ReadonlySet<string>;
  projectSlug?: string;
  onSelectDay: (day: Date) => void;
  onOpenTask?: (taskId: string) => void;
  onMoveTask?: (taskId: string, grabbedDay: Date, targetDay: Date) => void;
};

export default function MonthGrid({
  weeks,
  tasks,
  visibleMonth,
  selectedDay = null,
  finalSlugs,
  onSelectDay,
}: MonthGridProps): JSX.Element {
  const { t } = useTranslation();
  const weekdayTemplate = weeks[0] ?? [];

  const tasksByDayKey = useMemo(() => {
    const map = new Map<string, GridTask[]>();
    if (weeks.length === 0) return map;

    const gridStart = startOfDay(weeks[0][0]);
    const lastWeek = weeks[weeks.length - 1];
    const gridEnd = startOfDay(lastWeek[lastWeek.length - 1]);

    for (const task of tasks) {
      const start = startOfDay(task.scheduleStart);
      const end = startOfDay(task.scheduleEnd);
      if (end < gridStart || start > gridEnd) continue;

      const clippedStart = start < gridStart ? gridStart : start;
      const clippedEnd = end > gridEnd ? gridEnd : end;
      const spanDays = differenceInCalendarDays(clippedEnd, clippedStart);

      for (let offset = 0; offset <= spanDays; offset += 1) {
        const current = new Date(clippedStart);
        current.setDate(clippedStart.getDate() + offset);
        const key = format(current, "yyyy-MM-dd");
        const bucket = map.get(key);
        if (bucket) {
          bucket.push(task);
        } else {
          map.set(key, [task]);
        }
      }
    }

    for (const [key, list] of map.entries()) {
      map.set(key, sortDayTasksByUrgency(list, finalSlugs));
    }

    return map;
  }, [weeks, tasks, finalSlugs]);

  return (
    <div
      aria-label={t("tasks:calendar.title")}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain select-none"
    >
      <div className="sticky top-0 z-20 grid shrink-0 grid-cols-7 border-b border-border/80 bg-background/95 backdrop-blur-md">
        {weekdayTemplate.map((day) => (
          <div
            key={`weekday-${day.toISOString()}`}
            className="border-r border-border/50 px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground last:border-r-0"
          >
            {formatDate(day, { weekday: "short" })}
          </div>
        ))}
      </div>

      <div
        className="grid min-h-0 flex-1"
        style={{
          gridTemplateRows: `repeat(${Math.max(weeks.length, 1)}, minmax(5.5rem, 1fr))`,
        }}
      >
        {weeks.map((week) => (
          <div
            key={`week-${week[0].toISOString()}`}
            data-calendar-week=""
            className="grid min-h-0 grid-cols-7 overflow-hidden border-b border-border/60 last:border-b-0"
          >
            {week.map((day) => {
              const dayKey = format(day, "yyyy-MM-dd");
              const dayTasks = tasksByDayKey.get(dayKey) ?? [];
              const inMonth = isSameMonth(day, visibleMonth);
              const today = isToday(day);
              const weekend = isWeekend(day);
              const isSelected = selectedDay
                ? isSameDay(day, selectedDay)
                : false;
              const visibleDots = dayTasks.slice(0, MAX_VISIBLE_DOTS);
              const extraCount = dayTasks.length - visibleDots.length;

              const dayLabel = formatDate(day, {
                weekday: "long",
                month: "long",
                day: "numeric",
              });

              return (
                <button
                  key={dayKey}
                  type="button"
                  data-testid={`calendar-day-${dayKey}`}
                  onClick={() => onSelectDay(day)}
                  aria-label={`${t("tasks:calendar.dayTasksAriaLabel", { date: dayLabel })} (${t("tasks:calendar.dayTaskCount", { count: dayTasks.length })})`}
                  className={cn(
                    "group/day relative flex min-h-0 min-w-0 cursor-pointer flex-col justify-between overflow-hidden border-r border-border/50 p-2 text-left outline-none transition-[background-color,transform] duration-150 ease-out last:border-r-0 sm:p-2.5",
                    weekend && "bg-muted/20",
                    !inMonth && "bg-muted/10 text-muted-foreground/55",
                    today && "bg-primary/[0.035]",
                    isSelected &&
                      "bg-accent/60 ring-1 ring-inset ring-primary/40",
                    "hover:bg-accent/45 active:scale-[0.99] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors",
                        today
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : inMonth
                            ? "text-foreground group-hover/day:bg-accent"
                            : "text-muted-foreground/55",
                      )}
                    >
                      {format(day, "d")}
                    </span>

                    {dayTasks.length > 0 && (
                      <span
                        className={cn(
                          "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums transition-colors",
                          inMonth
                            ? "bg-muted/85 text-muted-foreground group-hover/day:bg-background group-hover/day:text-foreground"
                            : "bg-muted/50 text-muted-foreground/60",
                        )}
                      >
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  {dayTasks.length > 0 && (
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
                      {visibleDots.map((task) => {
                        const tone = resolveCalendarDotTone(task, finalSlugs);
                        return (
                          <span
                            key={task.id}
                            data-calendar-dot={tone}
                            title={task.title}
                            className={cn(
                              "size-2 shrink-0 rounded-full transition-transform duration-150 ease-out group-hover/day:scale-110 sm:size-2.5",
                              CALENDAR_DOT_CLASSES[tone],
                              !inMonth && "opacity-55",
                            )}
                          />
                        );
                      })}
                      {extraCount > 0 && (
                        <span className="text-[10px] font-semibold leading-none text-muted-foreground tabular-nums">
                          +{extraCount}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
