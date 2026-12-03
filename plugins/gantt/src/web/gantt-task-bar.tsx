import { useT, useToast, useUpdateTask } from "@kaneo/plugin-sdk/web";
import { differenceInCalendarDays, format, startOfDay } from "date-fns";
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import { getBarGridColumns } from "./bar-grid-columns.js";
import { getBarLayout } from "./bar-layout.js";
import { GANTT_BAR_STYLES, resolveGanttBarTone } from "./bar-tone.js";
import { cn } from "./cn.js";
import { type DateRange, type DragKind, dragRange } from "./drag-range.js";
import { ganttHistory } from "./gantt-history.js";
import type { ScheduledTask } from "./scheduled-task.js";
import type { GanttTimeline } from "./timeline.js";

const CLICK_MOVE_THRESHOLD_PX = 4;
const MOBILE_MOVE_THRESHOLD_PX = 14;

type GanttTaskBarProps = {
  task: ScheduledTask;
  timeline: Pick<GanttTimeline, "days" | "rangeStart" | "gridTemplateColumns">;
  pixelsPerDay: number;
  isMobile?: boolean;
  isFinalColumn?: boolean;
  onOpenTask: () => void;
};

export function GanttTaskBar({
  task,
  timeline,
  pixelsPerDay,
  isMobile = false,
  isFinalColumn = false,
  onOpenTask,
}: GanttTaskBarProps) {
  const t = useT();
  const toast = useToast();
  const updateTask = useUpdateTask();
  const [dragDisplay, setDragDisplay] = useState<DateRange | null>(null);

  useEffect(() => {
    if (!dragDisplay) return;
    const startMatches =
      differenceInCalendarDays(task.scheduleStart, dragDisplay.start) === 0;
    const endMatches =
      differenceInCalendarDays(task.scheduleEnd, dragDisplay.end) === 0;
    if (startMatches && endMatches) {
      setDragDisplay(null);
    }
  }, [dragDisplay, task.scheduleEnd, task.scheduleStart]);

  const displayStart = dragDisplay?.start ?? task.scheduleStart;
  const displayEnd = dragDisplay?.end ?? task.scheduleEnd;

  const trackCount = timeline.days.length;
  const { barInView, lineStart, lineEnd } = getBarGridColumns(
    displayStart,
    displayEnd,
    timeline.rangeStart,
    trackCount,
  );

  const startIsVisible =
    differenceInCalendarDays(task.scheduleStart, timeline.rangeStart) >= 0;
  const endIsVisible =
    differenceInCalendarDays(task.scheduleEnd, timeline.rangeStart) <
    trackCount;

  const persistDates = useCallback(
    async (next: DateRange): Promise<boolean> => {
      const before = { startDate: task.startDate, dueDate: task.dueDate };
      const after = {
        startDate: startOfDay(next.start).toISOString(),
        dueDate: startOfDay(next.end).toISOString(),
      };
      try {
        await updateTask(task.id, after);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : t("updateDatesError"),
        );
        return false;
      }
      ganttHistory.record({
        label: task.title,
        undo: () => updateTask(task.id, before),
        redo: () => updateTask(task.id, after),
      });
      return true;
    },
    [task.id, task.title, task.startDate, task.dueDate, updateTask, toast, t],
  );

  const pxPerDay = Math.max(pixelsPerDay, 1e-6);
  const moveThresholdPx = isMobile
    ? MOBILE_MOVE_THRESHOLD_PX
    : CLICK_MOVE_THRESHOLD_PX;

  const beginDrag = (kind: DragKind, originX: number) => {
    const initial = { start: task.scheduleStart, end: task.scheduleEnd };
    const rangeAt = (clientX: number) =>
      dragRange(
        kind,
        initial,
        timeline.days,
        timeline.rangeStart,
        clientX - originX,
        pxPerDay,
      );

    const onMove = (event: PointerEvent) => {
      setDragDisplay(rangeAt(event.clientX));
    };

    const onUp = async (event: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (event.type === "pointercancel") {
        setDragDisplay(null);
        return;
      }
      const next = rangeAt(event.clientX);
      if (
        kind === "move" &&
        Math.abs(event.clientX - originX) < moveThresholdPx
      ) {
        setDragDisplay(null);
        onOpenTask();
        return;
      }
      if (
        next.start.getTime() === initial.start.getTime() &&
        next.end.getTime() === initial.end.getTime()
      ) {
        setDragDisplay(null);
        return;
      }
      const ok = await persistDates(next);
      if (!ok) {
        setDragDisplay(null);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleResizePointerDown =
    (kind: "start" | "end") => (event: ReactPointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      beginDrag(kind, event.clientX);
    };

  const handleMovePointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (!startIsVisible || !endIsVisible) {
      onOpenTask();
      return;
    }
    beginDrag("move", event.clientX);
  };

  if (!barInView || lineEnd <= lineStart) {
    return null;
  }

  const { labelOutside, showResizeHandles } = getBarLayout({
    isMobile,
    barWidthPx: (lineEnd - lineStart) * pxPerDay,
    lineEnd,
    trackCount,
  });

  const tone = resolveGanttBarTone(task.status, displayEnd, isFinalColumn);
  const styleSet = GANTT_BAR_STYLES[tone];
  const durationDays =
    Math.max(0, differenceInCalendarDays(displayEnd, displayStart)) + 1;

  return (
    <div
      className="gantt:pointer-events-none gantt:absolute gantt:inset-0 gantt:z-[1] gantt:grid gantt:items-center"
      style={{
        gridTemplateColumns: timeline.gridTemplateColumns,
      }}
    >
      <div
        style={{ gridColumn: `${lineStart} / ${lineEnd}` }}
        className={cn(
          "gantt:group gantt:pointer-events-auto gantt:relative gantt:mx-1 gantt:flex gantt:h-8 gantt:min-w-0 gantt:items-stretch gantt:rounded-lg gantt:border gantt:bg-background gantt:text-left gantt:text-xs gantt:font-medium gantt:leading-none gantt:text-foreground gantt:shadow-2xs gantt:transition-[border-color,background-color,box-shadow] gantt:duration-150 gantt:sm:h-7",
          styleSet.bar,
          dragDisplay &&
            "gantt:z-30 gantt:shadow-md gantt:ring-2 gantt:ring-primary/35",
        )}
      >
        {dragDisplay && (
          <div className="gantt:pointer-events-none gantt:absolute gantt:-top-7 gantt:left-0 gantt:z-40 gantt:whitespace-nowrap gantt:rounded-md gantt:border gantt:border-border gantt:bg-popover gantt:px-2 gantt:py-0.5 gantt:text-[11px] gantt:font-medium gantt:text-popover-foreground gantt:shadow-md gantt:tabular-nums">
            {format(displayStart, "MMM d")} – {format(displayEnd, "MMM d")} ·{" "}
            {durationDays}d
          </div>
        )}

        <div
          className={cn(
            "gantt:my-1 gantt:ml-1 gantt:w-0.5 gantt:shrink-0 gantt:rounded-full",
            styleSet.accent,
          )}
        />

        {showResizeHandles && (
          <button
            type="button"
            aria-label={t("resizeStart")}
            disabled={!startIsVisible}
            onPointerDown={handleResizePointerDown("start")}
            className={cn(
              "gantt:relative gantt:z-20 gantt:flex gantt:shrink-0 gantt:cursor-ew-resize gantt:touch-none gantt:items-center gantt:justify-center gantt:opacity-0 gantt:transition-opacity gantt:duration-150 gantt:group-hover:opacity-100 gantt:focus-visible:opacity-100 gantt:disabled:pointer-events-none gantt:disabled:opacity-0",
              "gantt:w-4 gantt:sm:w-2.5",
              "gantt:focus-visible:outline-none gantt:focus-visible:ring-2 gantt:focus-visible:ring-ring",
            )}
          >
            <span className="gantt:h-3 gantt:w-0.5 gantt:rounded-full gantt:bg-foreground/45" />
          </button>
        )}

        <button
          type="button"
          aria-label={t("taskAriaLabel", { title: task.title })}
          className="gantt:relative gantt:z-10 gantt:flex gantt:min-w-0 gantt:flex-1 gantt:cursor-grab gantt:touch-manipulation gantt:items-center gantt:overflow-hidden gantt:px-1.5 gantt:text-left gantt:active:cursor-grabbing gantt:focus-visible:outline-none"
          onPointerDown={handleMovePointerDown}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onOpenTask();
            }
          }}
        >
          <span
            className={cn(
              "gantt:relative gantt:z-10 gantt:block gantt:truncate",
              tone === "done" &&
                "gantt:text-muted-foreground gantt:line-through",
              labelOutside && "gantt:sr-only",
            )}
          >
            {task.title}
          </span>
        </button>

        {showResizeHandles && (
          <button
            type="button"
            aria-label={t("resizeDue")}
            disabled={!endIsVisible}
            onPointerDown={handleResizePointerDown("end")}
            className={cn(
              "gantt:relative gantt:z-20 gantt:flex gantt:shrink-0 gantt:cursor-ew-resize gantt:touch-none gantt:items-center gantt:justify-center gantt:opacity-0 gantt:transition-opacity gantt:duration-150 gantt:group-hover:opacity-100 gantt:focus-visible:opacity-100 gantt:disabled:pointer-events-none gantt:disabled:opacity-0",
              "gantt:w-4 gantt:sm:w-2.5",
              "gantt:focus-visible:outline-none gantt:focus-visible:ring-2 gantt:focus-visible:ring-ring",
            )}
          >
            <span className="gantt:h-3 gantt:w-0.5 gantt:rounded-full gantt:bg-foreground/45" />
          </button>
        )}
      </div>
      {labelOutside && (
        <span
          aria-hidden="true"
          style={{ gridColumn: `${lineEnd} / ${trackCount + 1}` }}
          className="gantt:min-w-0 gantt:truncate gantt:pl-1.5 gantt:text-xs gantt:font-medium gantt:text-foreground/85"
        >
          {task.title}
        </span>
      )}
    </div>
  );
}
