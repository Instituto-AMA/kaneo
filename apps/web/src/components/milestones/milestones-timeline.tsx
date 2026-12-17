import { Milestone as MilestoneIcon, PlusIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MilestoneFormDialog } from "@/components/milestones/milestone-form-dialog";
import { errorMessage } from "@/components/project/error-message";
import { DependencyArrowPaths } from "@/components/timeline/dependency-arrow-paths";
import { DependencyArrows } from "@/components/timeline/dependency-arrows";
import { dependencyPath } from "@/components/timeline/dependency-path";
import { parseDate } from "@/components/timeline/parse-date";
import { TaskTimelineBar } from "@/components/timeline/task-timeline-bar";
import { TaskTimelineLabel } from "@/components/timeline/task-timeline-label";
import {
  type TimelineArrow,
  type TimelineLink,
  timelineArrows,
} from "@/components/timeline/timeline-arrows";
import { TimelineGrid } from "@/components/timeline/timeline-grid";
import { TimelineHeader } from "@/components/timeline/timeline-header";
import { TimelineTodayLine } from "@/components/timeline/timeline-today-line";
import {
  timelineHistory,
  undoAction,
} from "@/components/timeline/timeline-history";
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
import { useTimelineUndo } from "@/components/timeline/use-timeline-undo";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import useLiveMilestones from "@/hooks/queries/milestone/use-live-milestones";
import useGetProjectTaskRelations from "@/hooks/queries/task-relation/use-get-project-task-relations";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import type { MilestoneWithProgress } from "@/types/milestone";
import { dependencyOrder } from "./dependency-order";
import { milestoneBoardTasks } from "./milestone-board-tasks";
import { MilestoneDetailsSheet } from "./milestone-details-sheet";
import { MilestoneRowLabel } from "./milestone-row-label";
import { MilestoneTimelineRow } from "./milestone-timeline-row";
import {
  placeBars,
  rowHeight,
  rowKey,
  type TimelineRow,
  taskBarKey,
  timelineRows,
} from "./timeline-rows";
import { useMilestoneConnect } from "./use-milestone-connect";

export type MilestonesTimelineProps = {
  workspaceId: string;
  projectId: string;
  onOpenTask: (taskId: string) => void;
};

/** Width of the sticky name column, in pixels (w-72). */
const LABEL_WIDTH = 288;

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
  const { data: relations } = useGetProjectTaskRelations(projectId);
  const { mutateAsync: updateMilestone } = useUpdateMilestone();
  const layerRef = useRef<HTMLDivElement>(null);
  const [selectedArrow, setSelectedArrow] = useState<string | null>(null);
  const [hoveredArrow, setHoveredArrow] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Task arrows are many; only the hovered task's show, so they explain one
  // task at a time instead of covering the bars.
  const [hoveredTask, setHoveredTask] = useState<string | null>(null);
  const { canUpdateProjects, canUpdateTasks } = useWorkspacePermission();
  const canEdit = canUpdateProjects();
  const canEditTasks = canUpdateTasks();
  const undoKeys = useTimelineUndo();

  // Ordered by dependency, so a milestone sits right under what blocks it
  // and its arrow is a short drop instead of a line across the chart.
  const dated = useMemo(
    () =>
      dependencyOrder(
        (milestones ?? []).filter(
          (milestone) =>
            parseDate(milestone.startDate) || parseDate(milestone.targetDate),
        ),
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

  const rows = useMemo<TimelineRow[]>(
    () => timelineRows(dated, expanded, board),
    [dated, expanded, board],
  );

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
  const contentHeight = rows.reduce((sum, row) => sum + rowHeight(row), 0);

  const bars = useMemo(() => placeBars(rows, range, zoom), [rows, range, zoom]);
  const { draft, start: startConnect } = useMilestoneConnect({
    projectId,
    milestones: milestones ?? [],
    bars,
    layerRef,
  });

  useEffect(() => {
    timelineHistory.clear();
  }, [projectId]);

  const arrows = useMemo(() => {
    const names = new Map(dated.map((m) => [m.id, m.name]));
    const taskKeys = new Map<string, string>();
    for (const row of rows) {
      if (row.kind !== "task") continue;
      const { task } = row.item;
      taskKeys.set(
        taskBarKey(task.id),
        projectSlug && task.number !== null
          ? `${projectSlug}-${task.number}`
          : task.title,
      );
    }
    const milestoneLinks: TimelineLink[] = dated.flatMap((milestone) =>
      milestone.blockedBy.map((blocker) => ({
        id: `${blocker}>${milestone.id}`,
        from: blocker,
        to: milestone.id,
      })),
    );
    const taskLinks: TimelineLink[] = (relations ?? [])
      .filter((relation) => relation.relationType === "blocks")
      .map((relation) => ({
        id: relation.id,
        from: taskBarKey(relation.sourceTaskId),
        to: taskBarKey(relation.targetTaskId),
      }));
    const milestoneIds = new Set(milestoneLinks.map((link) => link.id));
    return timelineArrows(bars, [...milestoneLinks, ...taskLinks]).map(
      (arrow) => {
        const isMilestone = milestoneIds.has(arrow.id);
        const from = isMilestone
          ? names.get(arrow.from)
          : taskKeys.get(arrow.from);
        const to = isMilestone ? names.get(arrow.to) : taskKeys.get(arrow.to);
        const title = [
          t("tasks:milestones.blocksArrow", { from, to }),
          arrow.conflict ? t("tasks:milestones.dependencyConflict") : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return {
          ...arrow,
          title,
          kind: isMilestone ? ("milestone" as const) : ("task" as const),
          removable: isMilestone && canEdit,
          // A task's arrows show only while its row is hovered; taking the
          // pointer would hide them again.
          hoverable: isMilestone,
        };
      },
    );
  }, [bars, dated, relations, rows, projectSlug, canEdit, t]);

  const visibleArrows = useMemo(
    () =>
      arrows.filter(
        (arrow) =>
          arrow.kind === "milestone" ||
          (hoveredTask !== null &&
            (arrow.from === hoveredTask || arrow.to === hoveredTask)),
      ),
    [arrows, hoveredTask],
  );

  // While connecting, the line snaps to the arrow it would create once it is
  // over a milestone that can take it.
  const draftPath = useMemo(() => {
    if (!draft) return null;
    const target =
      draft.valid && draft.targetId ? bars.get(draft.targetId) : null;
    const d = target
      ? dependencyPath(
          draft.from,
          { x: target.startX, y: target.centerY },
          target.centerY > draft.from.y ? target.rowTop : target.rowBottom,
        ).d
      : `M ${draft.from.x} ${draft.from.y} L ${draft.to.x} ${draft.to.y}`;
    return { d, valid: draft.valid };
  }, [bars, draft]);

  const removeArrow = useCallback(
    async (arrow: TimelineArrow) => {
      const target = dated.find((m) => m.id === arrow.to);
      const source = dated.find((m) => m.id === arrow.from);
      if (!target) return;
      setSelectedArrow(null);
      const before = target.blockedBy;
      const after = before.filter((id) => id !== arrow.from);
      const names = { from: source?.name ?? "", to: target.name };
      const save = (blockedBy: string[]) =>
        updateMilestone({ id: target.id, projectId, blockedBy });
      try {
        await save(after);
      } catch (error) {
        toast.error(errorMessage(error, t("tasks:milestones.saveError")));
        return;
      }
      timelineHistory.record({
        label: t("tasks:milestones.history.dependency", names),
        undo: () => save(before),
        redo: () => save(after),
      });
      toast.success(t("tasks:milestones.dependencyRemoved", names), {
        action: undoAction(t),
      });
    },
    [dated, projectId, t, updateMilestone],
  );

  useEffect(() => {
    if (!selectedArrow) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedArrow(null);
    };
    // A press anywhere but the arrow and its remove button lets go of it.
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-arrow-control]")
      ) {
        return;
      }
      setSelectedArrow(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [selectedArrow]);

  const details =
    (milestones ?? []).find((milestone) => milestone.id === detailsId) ?? null;
  const detailsTasks = useMemo(
    () => milestoneBoardTasks(board, detailsId),
    [board, detailsId],
  );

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
          item={row.item}
          projectSlug={projectSlug}
          onOpen={onOpenTask}
          last={row.last}
        />
      );
    }
    if (row.kind === "noTasks") {
      return (
        <div className="relative flex h-8 items-center pl-9 text-muted-foreground text-xs">
          <span
            aria-hidden="true"
            className="absolute top-0 left-[19px] h-1/2 w-px bg-border"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-[19px] h-px w-3 bg-border"
          />
          {t("tasks:milestones.noScheduledTasks")}
        </div>
      );
    }
    return (
      <MilestoneRowLabel
        milestone={row.milestone}
        expanded={expanded.has(row.milestone.id)}
        onToggle={() => toggle(row.milestone.id)}
        onOpenDetails={() => {
          scrollToMilestone(row.milestone);
          setDetailsId(row.milestone.id);
        }}
      />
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
        {(canEdit || canEditTasks) && (
          <span className="ml-auto hidden text-muted-foreground text-xs md:inline">
            {t("tasks:milestones.timelineHint", { undo: undoKeys })}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2 p-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <div role="alert" className="p-6 text-sm text-destructive-foreground">
          {t("tasks:milestones.loadError")}
        </div>
      ) : isEmpty ? (
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MilestoneIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={2}>
              {t("tasks:milestones.empty")}
            </EmptyTitle>
            <EmptyDescription>
              {t("tasks:milestones.emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
          {canEdit ? (
            <EmptyContent>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreating(true)}
              >
                <PlusIcon aria-hidden="true" />
                {t("tasks:milestones.new")}
              </Button>
            </EmptyContent>
          ) : null}
          <MilestoneFormDialog
            projectId={projectId}
            open={creating}
            onOpenChange={setCreating}
          />
        </Empty>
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
                {/* Drawn before the rows so the bars cover the lines. */}
                <div
                  className="pointer-events-none absolute top-0"
                  style={{ left: LABEL_WIDTH, width, height: contentHeight }}
                >
                  <DependencyArrowPaths
                    arrows={visibleArrows}
                    width={width}
                    height={contentHeight}
                    selectedId={selectedArrow}
                    hoveredId={hoveredArrow}
                  />
                </div>
                {rows.map((row) => (
                  <div
                    key={rowKey(row)}
                    onPointerEnter={
                      row.kind === "task"
                        ? () => setHoveredTask(taskBarKey(row.item.task.id))
                        : undefined
                    }
                    onPointerLeave={
                      row.kind === "task"
                        ? () => setHoveredTask(null)
                        : undefined
                    }
                    className={cn(
                      "group/line flex",
                      row.kind !== "milestone" &&
                        "motion-safe:animate-timeline-row-in",
                    )}
                  >
                    <div
                      className="sticky left-0 z-20 shrink-0 cursor-default border-r border-b border-b-border/60 bg-background"
                      style={{ width: LABEL_WIDTH, height: rowHeight(row) }}
                    >
                      <div className="h-full transition-colors duration-150 group-hover/line:bg-accent/40">
                        {renderLabel(row)}
                      </div>
                    </div>
                    {row.kind === "milestone" ? (
                      <MilestoneTimelineRow
                        milestone={row.milestone}
                        range={range}
                        zoom={zoom}
                        canEdit={canEdit}
                        width={width}
                        onToggleTasks={() => toggle(row.milestone.id)}
                        onConnectStart={(event) =>
                          startConnect(row.milestone.id, event)
                        }
                        dropTarget={
                          draft?.valid === true &&
                          draft.targetId === row.milestone.id
                        }
                      />
                    ) : (
                      <div
                        className="relative isolate h-8 border-b border-border/40 bg-muted/25 transition-colors duration-150 group-hover/line:bg-accent/30"
                        style={{ width }}
                      >
                        {row.kind === "task" ? (
                          <TaskTimelineBar
                            item={row.item}
                            projectSlug={projectSlug}
                            range={range}
                            zoom={zoom}
                            canEdit={canEditTasks}
                            onOpen={onOpenTask}
                          />
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
                <div
                  ref={layerRef}
                  className="pointer-events-none absolute top-0 z-10"
                  style={{ left: LABEL_WIDTH, width, height: contentHeight }}
                >
                  <DependencyArrows
                    arrows={visibleArrows}
                    width={width}
                    height={contentHeight}
                    selectedId={selectedArrow}
                    onSelect={setSelectedArrow}
                    onHover={setHoveredArrow}
                    onRemove={removeArrow}
                    draft={draftPath}
                  />
                </div>
              </div>
            </div>
          </div>

          <MilestoneDetailsSheet
            projectId={projectId}
            milestone={details}
            milestones={milestones ?? []}
            tasks={detailsTasks}
            canManage={canEdit}
            onClose={() => setDetailsId(null)}
            onSelectMilestone={setDetailsId}
            onOpenTask={(taskId) => {
              setDetailsId(null);
              onOpenTask(taskId);
            }}
          />

          {unscheduled.length > 0 ? (
            <div className="max-h-40 shrink-0 overflow-y-auto border-t p-4">
              <p className="text-sm font-medium text-foreground">
                {t("tasks:milestones.unscheduled")}
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {unscheduled.map((milestone) => (
                  <li
                    key={milestone.id}
                    className="text-sm text-muted-foreground"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailsId(milestone.id)}
                      className="rounded-sm font-medium text-foreground underline-offset-4 outline-none decoration-muted-foreground/60 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {milestone.name}
                    </button>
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
