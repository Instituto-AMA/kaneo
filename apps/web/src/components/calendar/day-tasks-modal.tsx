import { addDays, isSameDay, subDays } from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  IterationCw,
  Layers,
  Milestone,
  Plus,
  Search,
  Triangle,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatCycleTitle } from "@/components/cycles/cycle-format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { cn } from "@/lib/cn";
import { getColumnIcon } from "@/lib/column";
import { formatDate, formatDateShort } from "@/lib/format";
import { getInitials } from "@/lib/get-initials";
import { getPriorityLabel, getStatusDisplayLabel } from "@/lib/i18n/domain";
import { resolveLabelColor } from "@/lib/label-color";
import { getPriorityIcon } from "@/lib/priority";
import type Task from "@/types/task";
import {
  CALENDAR_DOT_CLASSES,
  resolveCalendarDotTone,
  sortDayTasksByUrgency,
} from "./calendar-dot-tone";
import type { CalendarTask } from "./calendar-task-bar";

export type DayModalTask = CalendarTask & Partial<Task>;

type DayTasksModalProps = {
  day: Date | null;
  tasks: DayModalTask[];
  projectId: string;
  projectSlug?: string;
  columns?: readonly {
    id: string;
    slug: string;
    name: string;
    icon?: string | null;
    isFinal?: boolean;
  }[];
  canCreateTask?: boolean;
  onClose: () => void;
  onSelectDay: (day: Date) => void;
  onOpenTask: (taskId: string) => void;
  onCreateTask?: (day: Date) => void;
};

type DayFilterTab = "all" | "open" | "done";

export function DayTasksModal(props: DayTasksModalProps) {
  if (!props.day) return null;
  return <DayTasksModalContent {...props} day={props.day} />;
}

function DayTasksModalContent({
  day,
  tasks,
  projectId,
  projectSlug,
  columns = [],
  canCreateTask = false,
  onClose,
  onSelectDay,
  onOpenTask,
  onCreateTask,
}: Omit<DayTasksModalProps, "day"> & { day: Date }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<DayFilterTab>("all");
  const [query, setQuery] = useState("");
  const { data: milestones = [] } = useGetMilestones(projectId);
  const { data: cycleData } = useGetProjectCycles(projectId, true);

  const dayTime = day.getTime();
  useEffect(() => {
    setTab("all");
    setQuery("");
  }, [dayTime]);

  const finalSlugs = useMemo(
    () =>
      new Set(
        columns
          .filter((col) => col.isFinal)
          .flatMap((col) => [col.slug, col.id]),
      ),
    [columns],
  );

  const columnsBySlug = useMemo(
    () => new Map(columns.map((col) => [col.slug, col])),
    [columns],
  );

  const milestonesById = useMemo(
    () => new Map(milestones.map((item) => [item.id, item.name])),
    [milestones],
  );

  const cyclesById = useMemo(() => {
    const fallback = (num: number) =>
      t("tasks:cycles.numberedTitle", { number: num });
    return new Map(
      (cycleData?.cycles ?? []).map((cycle) => [
        cycle.id,
        formatCycleTitle(cycle, fallback),
      ]),
    );
  }, [cycleData?.cycles, t]);

  const sortedTasks = useMemo(
    () => sortDayTasksByUrgency(tasks, finalSlugs),
    [tasks, finalSlugs],
  );

  const counts = useMemo(() => {
    let done = 0;
    for (const task of sortedTasks) {
      if (resolveCalendarDotTone(task, finalSlugs) === "done") done += 1;
    }
    return {
      all: sortedTasks.length,
      open: sortedTasks.length - done,
      done,
    };
  }, [sortedTasks, finalSlugs]);

  const visibleTasks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sortedTasks.filter((task) => {
      const tone = resolveCalendarDotTone(task, finalSlugs);
      if (tab === "open" && tone === "done") return false;
      if (tab === "done" && tone !== "done") return false;
      if (!needle) return true;
      const ticket =
        projectSlug && task.number != null
          ? `${projectSlug}-${task.number}`.toLowerCase()
          : "";
      return (
        task.title.toLowerCase().includes(needle) ||
        ticket.includes(needle) ||
        (task.assigneeName?.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [sortedTasks, finalSlugs, tab, query, projectSlug]);

  const isCurrentDay = isSameDay(day, new Date());
  const formattedDay = formatDate(day, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const completionPct =
    counts.all > 0 ? Math.round((counts.done / counts.all) * 100) : 0;

  return (
    <Dialog
      open={day !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[85vh] max-w-xl flex-col gap-0 overflow-hidden p-0"
      >
        <DialogHeader className="shrink-0 space-y-3 border-b border-border/80 bg-muted/20 px-5 pt-5 pb-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-7 items-center justify-center rounded-lg border border-border/80 bg-background text-primary shadow-xs">
                <CalendarDays className="size-3.5" />
              </span>
              {isCurrentDay && (
                <Badge variant="secondary" className="text-[11px] font-medium">
                  {t("tasks:calendar.today")}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                aria-label={t("tasks:calendar.previousDay")}
                onClick={() => onSelectDay(subDays(day, 1))}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                aria-label={t("tasks:calendar.nextDay")}
                onClick={() => onSelectDay(addDays(day, 1))}
              >
                <ChevronRight className="size-3.5" />
              </Button>
              {canCreateTask && onCreateTask && (
                <Button
                  type="button"
                  size="xs"
                  className="ml-1 gap-1"
                  onClick={() => onCreateTask(day)}
                >
                  <Plus className="size-3.5" />
                  <span>{t("tasks:calendar.newTaskForDay")}</span>
                </Button>
              )}
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t("common:actions.cancel")}
                    className="ml-0.5 text-muted-foreground hover:text-foreground"
                  />
                }
              >
                <X className="size-4" />
              </DialogClose>
            </div>
          </div>

          <div className="space-y-1">
            <DialogTitle className="text-lg font-semibold capitalize leading-snug tracking-tight text-foreground">
              {formattedDay}
            </DialogTitle>
            <DialogDescription className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                {counts.all > 0
                  ? t("tasks:calendar.dayModalSubtitle", { count: counts.all })
                  : t("tasks:calendar.dayModalEmptyTitle")}
              </span>
              {counts.all > 0 && (
                <span className="inline-flex items-center gap-2 font-medium tabular-nums">
                  <span>
                    {counts.done}/{counts.all} ({completionPct}%)
                  </span>
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-border/70">
                    <span
                      className="block h-full rounded-full bg-emerald-500 transition-[width] duration-200 ease-out"
                      style={{ width: `${completionPct}%` }}
                    />
                  </span>
                </span>
              )}
            </DialogDescription>
          </div>

          {counts.all > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div
                role="tablist"
                className="inline-flex rounded-lg border border-border/80 bg-background p-0.5 text-xs"
              >
                {(
                  [
                    {
                      id: "all",
                      label: t("tasks:calendar.filterAll"),
                      count: counts.all,
                    },
                    {
                      id: "open",
                      label: t("tasks:calendar.filterOpen"),
                      count: counts.open,
                    },
                    {
                      id: "done",
                      label: t("tasks:calendar.filterDone"),
                      count: counts.done,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "inline-flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                      tab === item.id
                        ? "bg-accent text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>

              {counts.all > 3 && (
                <div className="relative min-w-44 flex-1 sm:max-w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("tasks:calendar.searchDayTasks")}
                    className="h-7 w-full rounded-md border border-border/80 bg-background pr-2.5 pl-8 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring"
                  />
                </div>
              )}
            </div>
          )}
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {counts.all === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-border/80 bg-muted/40 text-muted-foreground">
                <CalendarDays className="size-5" />
              </div>
              <div className="max-w-xs space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {t("tasks:calendar.dayModalEmptyTitle")}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("tasks:calendar.dayModalEmptyDescription")}
                </p>
              </div>
              {canCreateTask && onCreateTask && (
                <Button
                  type="button"
                  size="sm"
                  className="mt-1 gap-1.5"
                  onClick={() => onCreateTask(day)}
                >
                  <Plus className="size-4" />
                  <span>{t("tasks:calendar.newTaskForDay")}</span>
                </Button>
              )}
            </div>
          ) : visibleTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {t("tasks:filterBar.noMatches")}
            </p>
          ) : (
            <ul className="space-y-2">
              {visibleTasks.map((task) => {
                const tone = resolveCalendarDotTone(task, finalSlugs);
                const col = columnsBySlug.get(task.status);
                const statusText = getStatusDisplayLabel(
                  task.status,
                  col?.name,
                );
                const taskKey =
                  projectSlug && task.number != null
                    ? `${projectSlug}-${task.number}`
                    : null;
                const isSingleDay = isSameDay(
                  task.scheduleStart,
                  task.scheduleEnd,
                );
                const startsOnDay = isSameDay(task.scheduleStart, day);
                const endsOnDay = isSameDay(task.scheduleEnd, day);
                const scheduleText = isSingleDay
                  ? t("tasks:calendar.allDay")
                  : endsOnDay
                    ? `${t("tasks:calendar.dueToday")} · ${formatDateShort(task.scheduleStart)} – ${formatDateShort(task.scheduleEnd)}`
                    : startsOnDay
                      ? `${t("tasks:calendar.startsToday")} · ${formatDateShort(task.scheduleStart)} – ${formatDateShort(task.scheduleEnd)}`
                      : `${formatDateShort(task.scheduleStart)} – ${formatDateShort(task.scheduleEnd)}`;

                const milestoneName = task.milestoneId
                  ? milestonesById.get(task.milestoneId)
                  : undefined;
                const cycleName = task.cycleId
                  ? cyclesById.get(task.cycleId)
                  : undefined;
                const subtaskCount =
                  task.subtasks?.length || task.subtaskCounts?.total || 0;
                const hasPriority =
                  Boolean(task.priority) && task.priority !== "no-priority";

                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTask(task.id);
                      }}
                      className="group flex w-full flex-col gap-2 rounded-xl border border-border/80 bg-card/60 p-3.5 text-left transition-[background-color,border-color,transform] duration-150 ease-out hover:border-border hover:bg-accent/40 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-2.5 shrink-0 rounded-full",
                              CALENDAR_DOT_CLASSES[tone],
                            )}
                          />
                          {taskKey && (
                            <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground">
                              {taskKey}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background/80 px-1.5 py-0.5 text-[11px] font-medium text-foreground/90 [&_svg]:size-3">
                            {getColumnIcon(
                              task.status,
                              col?.isFinal ?? finalSlugs.has(task.status),
                              col?.icon,
                            )}
                            <span className="max-w-28 truncate">
                              {statusText}
                            </span>
                          </span>
                          {tone === "overdue" && (
                            <span className="rounded-md bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500">
                              {t("tasks:calendar.overdueBadge")}
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                          <span>{scheduleText}</span>
                          {hasPriority && (
                            <span
                              title={getPriorityLabel(task.priority ?? "")}
                              className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium text-foreground/85 [&_svg]:size-3"
                            >
                              {getPriorityIcon(task.priority ?? "")}
                              <span className="hidden sm:inline">
                                {getPriorityLabel(task.priority ?? "")}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <p
                        className={cn(
                          "line-clamp-2 text-sm font-medium leading-snug text-foreground",
                          tone === "done" &&
                            "text-muted-foreground line-through decoration-muted-foreground/50",
                        )}
                      >
                        {task.title}
                      </p>

                      {(Boolean(task.labels?.length) ||
                        Boolean(milestoneName) ||
                        Boolean(cycleName) ||
                        (task.estimate !== null &&
                          task.estimate !== undefined) ||
                        subtaskCount > 0 ||
                        Boolean(task.assigneeName)) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            {task.labels?.slice(0, 4).map((label) => (
                              <span
                                key={label.id}
                                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground/85"
                              >
                                <span
                                  className="size-1.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: resolveLabelColor(
                                      label.color,
                                    ),
                                  }}
                                />
                                <span className="max-w-24 truncate">
                                  {label.name}
                                </span>
                              </span>
                            ))}
                            {(task.labels?.length ?? 0) > 4 && (
                              <span className="text-[10px] text-muted-foreground">
                                +{(task.labels?.length ?? 0) - 4}
                              </span>
                            )}

                            {milestoneName && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                <Milestone className="size-3 shrink-0" />
                                <span className="max-w-28 truncate">
                                  {milestoneName}
                                </span>
                              </span>
                            )}

                            {cycleName && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                <IterationCw className="size-3 shrink-0" />
                                <span className="max-w-28 truncate">
                                  {cycleName}
                                </span>
                              </span>
                            )}

                            {task.estimate !== null &&
                              task.estimate !== undefined && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                                  <Triangle className="size-2.5 shrink-0" />
                                  {task.estimate}
                                </span>
                              )}

                            {subtaskCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                                <Layers className="size-3 shrink-0" />
                                {t("tasks:calendar.subtasksBadge", {
                                  count: subtaskCount,
                                })}
                              </span>
                            )}
                          </div>

                          {task.assigneeName && (
                            <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Avatar className="size-4">
                                <AvatarImage
                                  src={task.assigneeImage ?? ""}
                                  alt={task.assigneeName}
                                />
                                <AvatarFallback className="text-[9px] font-semibold">
                                  {getInitials(task.assigneeName)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="max-w-28 truncate">
                                {task.assigneeName}
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
