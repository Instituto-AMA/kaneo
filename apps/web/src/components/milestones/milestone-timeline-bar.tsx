import { useCallback, useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { barGeometry } from "@/components/timeline/bar-geometry";
import {
  milestoneState,
  type MilestoneState,
} from "@/components/timeline/milestone-state";
import { parseDate } from "@/components/timeline/parse-date";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import { cn } from "@/lib/cn";
import { formatDateShort } from "@/lib/format";
import { toast } from "@/lib/toast";
import type { MilestoneWithProgress } from "@/types/milestone";
import { type BarDragDates, useBarDrag } from "./use-bar-drag";

type MilestoneTimelineBarProps = {
  milestone: MilestoneWithProgress;
  range: TimelineRange;
  zoom: TimelineZoom;
  canEdit: boolean;
};

/** Minimum width of a bar, so a same-day milestone stays visible. */
const MIN_BAR_WIDTH = 4;
/** Below this width the name does not fit inside the bar. */
const LABEL_INSIDE_MIN_WIDTH = 96;

const STATE_CLASSES: Record<MilestoneState, string> = {
  open: "bg-primary/25 border-primary/40",
  completed: "bg-emerald-500/25 border-emerald-500/40",
  overdue: "bg-red-500/20 border-red-500/40",
};

export function MilestoneTimelineBar({
  milestone,
  range,
  zoom,
  canEdit,
}: MilestoneTimelineBarProps) {
  const { t } = useTranslation();
  const updateMilestone = useUpdateMilestone();

  const start = useMemo(
    () => parseDate(milestone.startDate),
    [milestone.startDate],
  );
  const target = useMemo(
    () => parseDate(milestone.targetDate),
    [milestone.targetDate],
  );
  const state = milestoneState(milestone);

  const commit = useCallback(
    async (next: BarDragDates) => {
      try {
        await updateMilestone.mutateAsync({
          id: milestone.id,
          projectId: milestone.projectId,
          startDate: next.start.toISOString(),
          targetDate: next.end.toISOString(),
        });
      } catch {
        toast.error(t("tasks:milestones.saveError"));
      }
    },
    [milestone.id, milestone.projectId, t, updateMilestone],
  );

  // The drag hook always runs, but only bars are draggable: a diamond has a
  // single date, so there is no range to move.
  const initial = useMemo(() => {
    const fallback = start ?? target ?? new Date();
    return { start: start ?? fallback, end: target ?? fallback };
  }, [start, target]);

  const hintId = useId();
  const { preview, beginDrag, nudge, endNudge } = useBarDrag({
    range,
    zoom,
    initial,
    onCommit: commit,
  });

  const geometry = barGeometry(
    preview?.start ?? start,
    preview?.end ?? target,
    range,
    zoom,
  );

  if (!geometry) return null;

  if (geometry.kind === "diamond") {
    const date = start ?? target;
    return (
      // A zero-width anchor on the day's centre: the diamond is centred on it
      // and the name starts just past the diamond.
      <div className="absolute top-3 h-6 w-0" style={{ left: geometry.x }}>
        <div
          className={cn(
            "absolute top-1/2 left-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] border",
            STATE_CLASSES[state],
          )}
          title={
            date
              ? t("tasks:milestones.due", { date: formatDateShort(date) })
              : undefined
          }
        />
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 whitespace-nowrap text-xs font-medium text-foreground/80">
          {milestone.name}
        </span>
      </div>
    );
  }

  const { x, width } = geometry;
  const showLabelInside = width >= LABEL_INSIDE_MIN_WIDTH;
  const progress =
    milestone.progress.total > 0
      ? milestone.progress.completed / milestone.progress.total
      : 0;
  const title = t("tasks:milestones.dateRange", {
    start: start ? formatDateShort(start) : "",
    end: target ? formatDateShort(target) : "",
  });

  return (
    <>
      <div
        className={cn(
          "group absolute top-3 flex h-6 items-center overflow-hidden rounded-md border",
          STATE_CLASSES[state],
        )}
        style={{ left: x, width: Math.max(width, MIN_BAR_WIDTH) }}
        title={title}
      >
        <div
          className="pointer-events-none absolute inset-y-0 left-0 bg-foreground/15"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />

        {canEdit ? (
          <button
            type="button"
            aria-label={t("tasks:milestones.barStart", {
              name: milestone.name,
            })}
            className="absolute inset-y-0 left-0 z-20 w-2.5 cursor-ew-resize touch-none border-foreground/30 border-r bg-foreground/10 outline-none transition-colors hover:bg-foreground/30 focus-visible:bg-primary"
            onPointerDown={(event) => beginDrag("start", event)}
            onKeyDown={(event) => nudge("start", event)}
            onBlur={endNudge}
            aria-describedby={hintId}
          />
        ) : null}

        {canEdit ? (
          <button
            type="button"
            aria-label={milestone.name}
            className="relative z-10 flex h-full min-w-0 flex-1 cursor-move touch-none items-center px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            title={title}
            onPointerDown={(event) => beginDrag("move", event)}
            onKeyDown={(event) => nudge("move", event)}
            onBlur={endNudge}
            aria-describedby={hintId}
          >
            {showLabelInside ? (
              <span className="truncate text-xs font-medium text-foreground">
                {milestone.name}
              </span>
            ) : null}
          </button>
        ) : (
          <div className="relative z-10 flex h-full min-w-0 flex-1 items-center px-1.5">
            {showLabelInside ? (
              <span className="truncate text-xs font-medium text-foreground">
                {milestone.name}
              </span>
            ) : null}
          </div>
        )}

        {canEdit ? (
          <button
            type="button"
            aria-label={t("tasks:milestones.barEnd", {
              name: milestone.name,
            })}
            className="absolute inset-y-0 right-0 z-20 w-2.5 cursor-ew-resize touch-none border-foreground/30 border-l bg-foreground/10 outline-none transition-colors hover:bg-foreground/30 focus-visible:bg-primary"
            onPointerDown={(event) => beginDrag("end", event)}
            onKeyDown={(event) => nudge("end", event)}
            onBlur={endNudge}
            aria-describedby={hintId}
          />
        ) : null}
      </div>

      {canEdit ? (
        <span id={hintId} className="sr-only">
          {t("tasks:milestones.dragHint")}
        </span>
      ) : null}

      {showLabelInside ? null : (
        <span
          className="pointer-events-none absolute top-3 flex h-6 items-center whitespace-nowrap pl-1 text-xs font-medium text-foreground/80"
          style={{ left: x + Math.max(width, MIN_BAR_WIDTH) + 4 }}
        >
          {milestone.name}
        </span>
      )}
    </>
  );
}
