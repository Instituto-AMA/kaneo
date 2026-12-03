import { isBefore, isToday, startOfToday } from "date-fns";
import { type JSX, useLayoutEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { formatDate, formatDateShort } from "@/lib/format";
import {
  CALENDAR_DOT_CLASSES,
  resolveCalendarDotTone,
} from "./calendar-dot-tone";
import type { CalendarTask } from "./calendar-task-bar";
import { buildMonthAgenda } from "./month-agenda-model";

type MonthAgendaProps = {
  tasks: CalendarTask[];
  visibleMonth: Date;
  finalSlugs?: ReadonlySet<string>;
  projectSlug?: string;
  onSelectDay?: (day: Date) => void;
  onOpenTask: (taskId: string) => void;
};

export default function MonthAgenda({
  tasks,
  visibleMonth,
  finalSlugs,
  projectSlug,
  onSelectDay,
  onOpenTask,
}: MonthAgendaProps): JSX.Element {
  const { t } = useTranslation();
  const agenda = useMemo(
    () => buildMonthAgenda(visibleMonth, tasks),
    [visibleMonth, tasks],
  );
  const today = startOfToday();
  const anchorIndex = agenda.findIndex(({ day }) => !isBefore(day, today));
  const listRef = useRef<HTMLOListElement>(null);
  const anchorRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const anchor = anchorRef.current;
    if (!list) return;
    list.scrollTop = anchor ? anchor.offsetTop : 0;
  }, [visibleMonth]);

  if (agenda.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <p className="text-sm text-muted-foreground">
          {t("tasks:calendar.noTasksThisMonth")}
        </p>
      </div>
    );
  }

  return (
    <ol ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto">
      {agenda.map(({ day, tasks: dayTasks }, index) => {
        const isCurrentDay = isToday(day);
        return (
          <li
            key={day.toISOString()}
            ref={index === anchorIndex ? anchorRef : undefined}
            className="border-b border-border/60"
          >
            <button
              type="button"
              onClick={() => onSelectDay?.(day)}
              className={cn(
                "sticky top-0 z-10 flex w-full items-center justify-between gap-2 bg-background/95 px-4 pt-3 pb-2 text-left text-xs font-medium text-muted-foreground backdrop-blur",
                isCurrentDay && "text-foreground",
              )}
            >
              <span className="flex items-baseline gap-2">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    isCurrentDay && "bg-primary text-primary-foreground",
                  )}
                >
                  {formatDate(day, { day: "numeric" })}
                </span>
                <span className="capitalize">
                  {isCurrentDay
                    ? t("tasks:calendar.today")
                    : formatDate(day, { weekday: "long" })}
                </span>
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                {dayTasks.length}
              </span>
            </button>
            <ul className="flex flex-col gap-1.5 px-3 pb-3">
              {dayTasks.map((task) => {
                const tone = resolveCalendarDotTone(task, finalSlugs);
                const taskKey =
                  projectSlug && task.number != null
                    ? `${projectSlug}-${task.number}`
                    : undefined;
                const range = `${formatDateShort(task.scheduleStart)} – ${formatDateShort(task.scheduleEnd)}`;
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTask(task.id)}
                      aria-label={t("tasks:calendar.taskAriaLabel", {
                        title: task.title,
                        range,
                      })}
                      data-task-status={task.status}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-border/80 bg-card/60 px-3 py-2.5 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        className={cn(
                          "size-2.5 shrink-0 rounded-full",
                          CALENDAR_DOT_CLASSES[tone],
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {task.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {taskKey ? `${taskKey} · ${range}` : range}
                          {task.subtasks?.length
                            ? ` · ${t("tasks:calendar.subtasksBadge", { count: task.subtasks.length })}`
                            : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
