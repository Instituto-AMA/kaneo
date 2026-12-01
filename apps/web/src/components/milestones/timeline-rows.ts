import { barGeometry } from "@/components/timeline/bar-geometry";
import { parseDate } from "@/components/timeline/parse-date";
import {
  type ScheduledTask,
  scheduledTasks,
} from "@/components/timeline/scheduled-tasks";
import {
  TASK_BAR_TOP,
  TASK_ROW_HEIGHT,
} from "@/components/timeline/task-timeline-bar";
import type { PlacedBar } from "@/components/timeline/timeline-arrows";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress } from "@/types/milestone";
import type { ProjectWithTasks } from "@/types/project";

/** Height of one milestone row, in pixels (h-12). */
export const MILESTONE_ROW_HEIGHT = 48;
/** Centre of a milestone bar inside its row (top-3 + half of h-6). */
const MILESTONE_BAR_CENTER = 24;
/** Narrowest a milestone bar is drawn. */
const MIN_BAR_WIDTH = 4;

export type TimelineRow =
  | { kind: "milestone"; milestone: MilestoneWithProgress }
  | { kind: "task"; item: ScheduledTask; last: boolean }
  | { kind: "noTasks"; milestoneId: string };

/** Key of a task's bar among the placed bars; milestones use their id. */
export const taskBarKey = (taskId: string) => `task:${taskId}`;

export const rowHeight = (row: TimelineRow) =>
  row.kind === "milestone" ? MILESTONE_ROW_HEIGHT : TASK_ROW_HEIGHT;

export const rowKey = (row: TimelineRow) =>
  row.kind === "milestone"
    ? row.milestone.id
    : row.kind === "task"
      ? taskBarKey(row.item.task.id)
      : `none:${row.milestoneId}`;

/** Each dated milestone, followed by its dated tasks when it is expanded. */
export function timelineRows(
  milestones: MilestoneWithProgress[],
  expanded: ReadonlySet<string>,
  board: Pick<ProjectWithTasks, "columns" | "plannedTasks"> | undefined,
): TimelineRow[] {
  const rows: TimelineRow[] = [];
  for (const milestone of milestones) {
    rows.push({ kind: "milestone", milestone });
    if (!expanded.has(milestone.id)) continue;
    const tasks = board ? scheduledTasks(board, milestone.id) : [];
    if (tasks.length === 0) {
      rows.push({ kind: "noTasks", milestoneId: milestone.id });
    }
    tasks.forEach((item, index) => {
      rows.push({ kind: "task", item, last: index === tasks.length - 1 });
    });
  }
  return rows;
}

/**
 * Where every bar on screen sits, keyed by milestone id or `taskBarKey`, so
 * arrows can be drawn between any two of them.
 */
export function placeBars(
  rows: TimelineRow[],
  range: TimelineRange,
  zoom: TimelineZoom,
): Map<string, PlacedBar> {
  const bars = new Map<string, PlacedBar>();
  let top = 0;
  for (const row of rows) {
    const height = rowHeight(row);
    if (row.kind === "milestone") {
      const start = parseDate(row.milestone.startDate);
      const end = parseDate(row.milestone.targetDate);
      const geometry = barGeometry(start, end, range, zoom);
      if (geometry) {
        bars.set(row.milestone.id, {
          startX: geometry.x,
          endX:
            geometry.kind === "bar"
              ? geometry.x + Math.max(geometry.width, MIN_BAR_WIDTH)
              : geometry.x,
          centerY: top + MILESTONE_BAR_CENTER,
          rowTop: top,
          rowBottom: top + height,
          start,
          end,
        });
      }
    } else if (row.kind === "task") {
      const { start, due } = row.item;
      const geometry = barGeometry(start, due, range, zoom);
      if (geometry) {
        bars.set(taskBarKey(row.item.task.id), {
          startX: geometry.x,
          endX:
            geometry.kind === "bar" ? geometry.x + geometry.width : geometry.x,
          centerY: top + TASK_BAR_TOP + 9,
          rowTop: top,
          rowBottom: top + height,
          start,
          end: due,
        });
      }
    }
    top += height;
  }
  return bars;
}
