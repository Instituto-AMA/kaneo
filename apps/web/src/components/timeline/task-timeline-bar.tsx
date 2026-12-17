import { useCallback, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  type BarDragDates,
  useBarDrag,
} from "@/components/milestones/use-bar-drag";
import { useUpdateTask } from "@/hooks/mutations/task/use-update-task";
import { cn } from "@/lib/cn";
import { formatDateShort } from "@/lib/format";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";
import { toast } from "@/lib/toast";
import { timelineHistory } from "./timeline-history";
import { barGeometry } from "./bar-geometry";
import { DragDatePill } from "./drag-date-pill";
import type { ScheduledTask, TaskTimelineState } from "./scheduled-tasks";
import type { TimelineRange, TimelineZoom } from "./timeline-scale";

/** Height of a task row on the timelines, in pixels (h-8). */
export const TASK_ROW_HEIGHT = 32;
/** Top of a task bar inside its row; the bar is 18px tall. */
export const TASK_BAR_TOP = 7;
/** Below this width the title does not fit inside the bar. */
const LABEL_INSIDE_MIN_WIDTH = 88;
/** Movement that turns a press into a drag instead of a click. */
const CLICK_SLOP = 3;

const STATE_CLASSES: Record<TaskTimelineState, string> = {
  planned: "border-slate-500/35 bg-slate-500/12 hover:bg-slate-500/22",
  open: "border-primary/35 bg-primary/15 hover:bg-primary/25",
  inProgress: "border-blue-500/45 bg-blue-500/20 hover:bg-blue-500/30",
  done: "border-emerald-500/40 bg-emerald-500/20 hover:bg-emerald-500/30",
  canceled:
    "border-dashed border-muted-foreground/40 bg-transparent hover:bg-muted/60",
};

type TaskTimelineBarProps = {
  item: ScheduledTask;
  /** Prefix of the task id, such as "INS". */
  projectSlug: string | undefined;
  range: TimelineRange;
  zoom: TimelineZoom;
  canEdit: boolean;
  onOpen: (taskId: string) => void;
};

/**
 * One dated task on a timeline: a pill from start to due, or a dot for a
 * single date. Click opens the task; with edit rights, dragging the pill
 * moves both dates and dragging an end changes just that date.
 */
export function TaskTimelineBar({
  item,
  projectSlug,
  range,
  zoom,
  canEdit,
  onOpen,
}: TaskTimelineBarProps) {
  const { t } = useTranslation();
  const { task, start, due, state } = item;
  const { mutateAsync: updateTask } = useUpdateTask();
  const pressX = useRef<number | null>(null);

  const initial = useMemo(() => {
    const fallback = start ?? due ?? new Date();
    return { start: start ?? fallback, end: due ?? fallback };
  }, [start, due]);

  const commit = useCallback(
    async (next: BarDragDates) => {
      // A task with one date keeps just that date when its dot moves.
      const changes = {
        ...(start ? { startDate: next.start.toISOString() } : {}),
        ...(due ? { dueDate: next.end.toISOString() } : {}),
      };
      const previous = {
        ...(start ? { startDate: task.startDate } : {}),
        ...(due ? { dueDate: task.dueDate } : {}),
      };
      try {
        await updateTask({ taskId: task.id, changes });
      } catch {
        toast.error(t("tasks:popover.dueDate.updateError"));
        return;
      }
      const name =
        projectSlug && task.number !== null
          ? `${projectSlug}-${task.number}`
          : task.title;
      timelineHistory.record({
        label: t("tasks:milestones.history.taskDates", { name }),
        undo: () => updateTask({ taskId: task.id, changes: previous }),
        redo: () => updateTask({ taskId: task.id, changes }),
      });
    },
    [start, due, task, projectSlug, t, updateTask],
  );

  const { preview, beginDrag } = useBarDrag({
    range,
    zoom,
    initial,
    onCommit: commit,
  });

  const shownStart = preview ? (start ? preview.start : null) : start;
  const shownDue = preview ? (due ? preview.end : null) : due;
  const geometry = barGeometry(shownStart, shownDue, range, zoom);
  if (!geometry) return null;

  const key =
    projectSlug && task.number !== null
      ? `${projectSlug}-${task.number}`
      : null;
  const dates =
    start && due
      ? t("tasks:milestones.dateRange", {
          start: formatDateShort(start),
          end: formatDateShort(due),
        })
      : formatDateShort((start ?? due) as Date);
  const statusText = getStatusDisplayLabel(task.status, item.column?.name);
  const title = [key, task.title, statusText, dates]
    .filter(Boolean)
    .join(" · ");

  const press = (
    kind: "start" | "end" | "move",
    event: React.PointerEvent<HTMLElement>,
  ) => {
    pressX.current = event.clientX;
    if (canEdit) beginDrag(kind, event);
  };
  // A press that turned into a drag must not also open the task.
  const open = (event: React.MouseEvent) => {
    if (
      pressX.current !== null &&
      Math.abs(event.clientX - pressX.current) > CLICK_SLOP
    ) {
      return;
    }
    onOpen(task.id);
  };

  if (geometry.kind === "diamond") {
    return (
      <>
        <div
          className="absolute h-[18px] w-0"
          style={{ left: geometry.x, top: TASK_BAR_TOP }}
        >
          <button
            type="button"
            aria-label={title}
            title={title}
            onPointerDown={(event) => press("move", event)}
            onClick={open}
            className={cn(
              "absolute top-1/2 left-0 size-3 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 outline-none transition-transform duration-150 ease-out hover:scale-125 focus-visible:ring-2 focus-visible:ring-ring",
              STATE_CLASSES[state],
              canEdit ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
            )}
          />
          <span
            className={cn(
              "pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 whitespace-nowrap text-[11px] text-muted-foreground",
              state === "canceled" && "line-through",
            )}
          >
            {task.title}
          </span>
        </div>
        {preview ? (
          <DragDatePill
            start={preview.start}
            end={preview.start}
            x={geometry.x - 6}
            top={TASK_BAR_TOP}
          />
        ) : null}
      </>
    );
  }

  const { x, width } = geometry;
  const inside = width >= LABEL_INSIDE_MIN_WIDTH;

  return (
    <>
      <div
        className={cn(
          "group/bar absolute flex h-[18px] items-center overflow-hidden rounded-full border transition-colors duration-150",
          STATE_CLASSES[state],
          preview && "shadow-md ring-1 ring-foreground/20",
        )}
        style={{ left: x, width, top: TASK_BAR_TOP }}
      >
        <button
          type="button"
          aria-label={title}
          title={title}
          onPointerDown={(event) => press("move", event)}
          onClick={open}
          className={cn(
            "flex h-full min-w-0 flex-1 touch-none items-center px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
            canEdit ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
          )}
        >
          {inside ? (
            <span
              className={cn(
                "truncate text-[11px] leading-none text-foreground/90",
                state === "canceled" && "line-through",
              )}
            >
              {task.title}
            </span>
          ) : null}
        </button>
        {canEdit && start && due ? (
          <>
            <span
              aria-hidden="true"
              data-no-pan=""
              onPointerDown={(event) => press("start", event)}
              className="absolute inset-y-0 left-0 w-2 cursor-ew-resize touch-none opacity-0 transition-opacity duration-150 after:absolute after:inset-y-1 after:left-[3px] after:w-px after:rounded-full after:bg-foreground/50 group-hover/bar:opacity-100"
            />
            <span
              aria-hidden="true"
              data-no-pan=""
              onPointerDown={(event) => press("end", event)}
              className="absolute inset-y-0 right-0 w-2 cursor-ew-resize touch-none opacity-0 transition-opacity duration-150 after:absolute after:inset-y-1 after:right-[3px] after:w-px after:rounded-full after:bg-foreground/50 group-hover/bar:opacity-100"
            />
          </>
        ) : null}
      </div>
      {inside ? null : (
        <span
          className={cn(
            "pointer-events-none absolute flex h-[18px] items-center whitespace-nowrap pl-1.5 text-[11px] text-muted-foreground",
            state === "canceled" && "line-through",
          )}
          style={{ left: x + width + 2, top: TASK_BAR_TOP }}
        >
          {task.title}
        </span>
      )}
      {preview ? (
        <DragDatePill
          start={preview.start}
          end={preview.end}
          x={x}
          top={TASK_BAR_TOP}
        />
      ) : null}
    </>
  );
}
