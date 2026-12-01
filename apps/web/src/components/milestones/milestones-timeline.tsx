import { ChevronRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { parseDate } from "@/components/timeline/parse-date";
import {
  type ScheduledTask,
  scheduledTasks,
} from "@/components/timeline/scheduled-tasks";
import {
  TASK_ROW_HEIGHT,
  TaskTimelineBar,
} from "@/components/timeline/task-timeline-bar";
import { TaskTimelineLabel } from "@/components/timeline/task-timeline-label";
import { TimelineGrid } from "@/components/timeline/timeline-grid";
import { TimelineHeader } from "@/components/timeline/timeline-header";
import { TimelineTodayLine } from "@/components/timeline/timeline-today-line";
import { TimelineZoomSelect } from "@/components/timeline/timeline-zoom-select";
import {
  buildTimelineRange,
  dateToX,
  timelineWidth,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { useDragToPan } from "@/components/timeline/use-drag-to-pan";
import { useGrowingRange } from "@/components/timeline/use-growing-range";
import { useScrollToToday } from "@/components/timeline/use-scroll-to-today";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useLiveMilestones from "@/hooks/queries/milestone/use-live-milestones";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import type { MilestoneWithProgress } from "@/types/milestone";
import { MilestoneTimelineRow } from "./milestone-timeline-row";

export type MilestonesTimelineProps = {
  workspaceId: string;
  projectId: string;
  onOpenTask: (taskId: string) => void;
};

/** Height of one milestone row, in pixels (h-12). */
const ROW_HEIGHT = 48;
/** Width of the sticky name column, in pixels (w-56). */
const LABEL_WIDTH = 224;

type TimelineRow =
  | { kind: "milestone"; milestone: MilestoneWithProgress }
  | { kind: "task"; item: ScheduledTask }
  | { kind: "noTasks"; milestoneId: string };

const rowHeight = (row: TimelineRow) =>
  row.kind === "milestone" ? ROW_HEIGHT : TASK_ROW_HEIGHT;

const rowKey = (row: TimelineRow) =>
  row.kind === "milestone"
    ? row.milestone.id
    : row.kind === "task"
      ? `task-${row.item.task.id}`
      : `none-${row.milestoneId}`;

export function MilestonesTimeline({
  projectId,
  onOpenTask,
}: MilestonesTimelineProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<TimelineZoom>("month");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const { data: milestones, isLoading, isError } = useLiveMilestones(projectId);
  const { data: board } = useGetTasks(projectId);
  const { canUpdateProjects } = useWorkspacePermission();
  const canEdit = canUpdateProjects();

  const dated = useMemo(
    () =>
      (milestones ?? []).filter(
        (milestone) =>
          parseDate(milestone.startDate) || parseDate(milestone.targetDate),
      ),
    [milestones],
  );

  const unscheduled = useMemo(
    () =>
      (milestones ?? []).filter(
        (milestone) =>
          !parseDate(milestone.startDate) && !parseDate(milestone.targetDate),
      ),
    [milestones],
  );

  const rows = useMemo<TimelineRow[]>(() => {
    const list: TimelineRow[] = [];
    for (const milestone of dated) {
      list.push({ kind: "milestone", milestone });
      if (!expanded.has(milestone.id)) continue;
      const tasks = board ? scheduledTasks(board, milestone.id) : [];
      if (tasks.length === 0) {
        list.push({ kind: "noTasks", milestoneId: milestone.id });
      }
      for (const item of tasks) list.push({ kind: "task", item });
    }
    return list;
  }, [dated, expanded, board]);

  const dates = useMemo(() => {
    const all: Date[] = [];
    for (const milestone of dated) {
      const start = parseDate(milestone.startDate);
      const target = parseDate(milestone.targetDate);
      if (start) all.push(start);
      if (target) all.push(target);
      for (const checkpoint of milestone.checkpoints) {
        const date = parseDate(checkpoint.date);
        if (date) all.push(date);
      }
    }
    if (all.length === 0) all.push(new Date());
    return all;
  }, [dated]);

  const isEmpty = (milestones?.length ?? 0) === 0;
  const hasTrack = !isLoading && !isError && !isEmpty;
  const baseRange = useMemo(
    () => buildTimelineRange(dates, zoom),
    [dates, zoom],
  );
  const range = useGrowingRange(scrollRef, baseRange, zoom, hasTrack);
  const width = timelineWidth(range, zoom);
  const scrollToToday = useScrollToToday(scrollRef, range, zoom);
  useDragToPan(scrollRef, hasTrack);
  const projectSlug = board?.slug;

  const toggle = (milestoneId: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(milestoneId)) next.delete(milestoneId);
      else next.add(milestoneId);
      return next;
    });

  const renderLabel = (row: TimelineRow) => {
    if (row.kind === "task") {
      return (
        <TaskTimelineLabel
          key={`task-${row.item.task.id}`}
          item={row.item}
          projectSlug={projectSlug}
          onOpen={onOpenTask}
        />
      );
    }
    if (row.kind === "noTasks") {
      return (
        <p
          key={`none-${row.milestoneId}`}
          className="flex h-8 items-center pl-9 text-muted-foreground text-xs"
        >
          {t("tasks:milestones.noScheduledTasks")}
        </p>
      );
    }
    const { milestone } = row;
    const open = expanded.has(milestone.id);
    return (
      <div
        key={milestone.id}
        className="flex h-12 w-full items-center gap-1 pr-3 pl-1"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-expanded={open}
          aria-label={t(
            open
              ? "tasks:milestones.collapseTasks"
              : "tasks:milestones.expandTasks",
            { name: milestone.name },
          )}
          onClick={() => toggle(milestone.id)}
        >
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-150 ease-out",
              open && "rotate-90",
            )}
          />
        </Button>
        <button
          type="button"
          onClick={() => scrollToMilestone(milestone)}
          onDoubleClick={() => toggle(milestone.id)}
          className="min-w-0 flex-1 truncate rounded-sm py-1 text-left text-sm text-foreground transition-colors hover:bg-accent/50"
        >
          {milestone.name}
        </button>
      </div>
    );
  };

  const scrollToMilestone = (milestone: MilestoneWithProgress) => {
    const element = scrollRef.current;
    if (!element) return;
    const date =
      parseDate(milestone.startDate) ?? parseDate(milestone.targetDate);
    if (!date) return;
    element.scrollTo({ left: Math.max(0, dateToX(date, range, zoom) - 16) });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
        <TimelineZoomSelect value={zoom} onChange={setZoom} />
        <Button variant="outline" size="sm" onClick={() => scrollToToday()}>
          {t("tasks:milestones.today")}
        </Button>
        <span className="ml-auto hidden text-muted-foreground text-xs md:inline">
          {t("tasks:milestones.timelineHint")}
        </span>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2 p-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-destructive">
          {t("tasks:milestones.loadError")}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 p-6 text-center">
          <p className="text-sm font-medium text-foreground">
            {t("tasks:milestones.empty")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("tasks:milestones.emptyDescription")}
          </p>
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 cursor-grab overflow-auto data-[panning]:cursor-grabbing"
          >
            <div style={{ width: LABEL_WIDTH + width }}>
              {/* The dates stay on top and the names on the left while the
                  panel scrolls either way. */}
              <div className="sticky top-0 z-30 flex bg-background">
                <div
                  className="sticky left-0 z-40 shrink-0 cursor-default border-r border-b bg-background"
                  style={{ width: LABEL_WIDTH }}
                />
                <div className="relative" style={{ width }}>
                  <TimelineHeader range={range} zoom={zoom} width={width} />
                </div>
              </div>
              <div className="relative">
                <div
                  className="pointer-events-none absolute inset-y-0"
                  style={{ left: LABEL_WIDTH, width }}
                >
                  <TimelineGrid range={range} zoom={zoom} />
                  <TimelineTodayLine range={range} zoom={zoom} />
                </div>
                {rows.map((row) => (
                  <div key={rowKey(row)} className="flex">
                    <div
                      className="sticky left-0 z-20 shrink-0 cursor-default border-r border-b border-b-border/60 bg-background"
                      style={{ width: LABEL_WIDTH, height: rowHeight(row) }}
                    >
                      {renderLabel(row)}
                    </div>
                    {row.kind === "milestone" ? (
                      <MilestoneTimelineRow
                        milestone={row.milestone}
                        range={range}
                        zoom={zoom}
                        canEdit={canEdit}
                        width={width}
                        onToggleTasks={() => toggle(row.milestone.id)}
                      />
                    ) : (
                      <div
                        className="relative h-8 border-b border-border/40 bg-muted/20"
                        style={{ width }}
                      >
                        {row.kind === "task" ? (
                          <TaskTimelineBar
                            item={row.item}
                            projectSlug={projectSlug}
                            range={range}
                            zoom={zoom}
                            onOpen={onOpenTask}
                          />
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {unscheduled.length > 0 ? (
            <div className="border-t p-4">
              <p className="text-sm font-medium text-foreground">
                {t("tasks:milestones.unscheduled")}
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {unscheduled.map((milestone) => (
                  <li
                    key={milestone.id}
                    className="text-sm text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      {milestone.name}
                    </span>
                    <span className="ml-2 text-xs">
                      {t("tasks:milestones.unscheduledHint")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
