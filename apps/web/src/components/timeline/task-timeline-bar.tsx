import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { formatDateShort } from "@/lib/format";
import { barGeometry } from "./bar-geometry";
import type { ScheduledTask, TaskTimelineState } from "./scheduled-tasks";
import type { TimelineRange, TimelineZoom } from "./timeline-scale";

/** Height of a task row on the timelines, in pixels (h-8). */
export const TASK_ROW_HEIGHT = 32;
/** Below this width the title does not fit inside the bar. */
const LABEL_INSIDE_MIN_WIDTH = 96;

const STATE_CLASSES: Record<TaskTimelineState, string> = {
  open: "border-foreground/25 bg-foreground/10",
  done: "border-emerald-500/40 bg-emerald-500/20",
  canceled: "border-dashed border-muted-foreground/40 bg-transparent",
};

type TaskTimelineBarProps = {
  item: ScheduledTask;
  /** Prefix of the task id, such as "INS". */
  projectSlug: string | undefined;
  range: TimelineRange;
  zoom: TimelineZoom;
  onOpen: (taskId: string) => void;
};

/** One dated task on a timeline: a bar from start to due, or a dot. */
export function TaskTimelineBar({
  item,
  projectSlug,
  range,
  zoom,
  onOpen,
}: TaskTimelineBarProps) {
  const { t } = useTranslation();
  const { task, start, due, state } = item;
  const geometry = barGeometry(start, due, range, zoom);
  if (!geometry) return null;

  const key =
    projectSlug && task.number !== null
      ? `${projectSlug}-${task.number}`
      : null;
  const title = [
    key,
    task.title,
    start && due
      ? t("tasks:milestones.dateRange", {
          start: formatDateShort(start),
          end: formatDateShort(due),
        })
      : formatDateShort((start ?? due) as Date),
  ]
    .filter(Boolean)
    .join(" · ");

  if (geometry.kind === "diamond") {
    return (
      <div className="absolute top-2 h-4 w-0" style={{ left: geometry.x }}>
        <button
          type="button"
          aria-label={title}
          title={title}
          onClick={() => onOpen(task.id)}
          className={cn(
            "absolute top-1/2 left-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring",
            STATE_CLASSES[state],
          )}
        />
        <span
          className={cn(
            "pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground",
            state === "canceled" && "line-through",
          )}
        >
          {task.title}
        </span>
      </div>
    );
  }

  const inside = geometry.width >= LABEL_INSIDE_MIN_WIDTH;
  return (
    <>
      <button
        type="button"
        aria-label={title}
        title={title}
        onClick={() => onOpen(task.id)}
        className={cn(
          "absolute top-2 flex h-4 items-center overflow-hidden rounded border px-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
          STATE_CLASSES[state],
        )}
        style={{ left: geometry.x, width: geometry.width }}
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
      {inside ? null : (
        <span
          className={cn(
            "pointer-events-none absolute top-2 flex h-4 items-center whitespace-nowrap pl-1 text-xs text-muted-foreground",
            state === "canceled" && "line-through",
          )}
          style={{ left: geometry.x + geometry.width + 2 }}
        >
          {task.title}
        </span>
      )}
    </>
  );
}
