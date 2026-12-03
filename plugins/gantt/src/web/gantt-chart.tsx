import type { PluginProjectColumn } from "@kaneo/plugin-sdk/web";
import { useT } from "@kaneo/plugin-sdk/web";
import { isToday, isWeekend } from "date-fns";
import { type RefObject, useMemo, useRef } from "react";
import { cn } from "./cn.js";
import { GanttDayHeader } from "./gantt-day-header.js";
import { GanttTaskRow } from "./gantt-task-row.js";
import type { ScheduledTask } from "./scheduled-task.js";
import { statusLabel } from "./status-label.js";
import type { GanttTimeline } from "./timeline.js";
import { usePanAndSlide } from "./use-pan-and-slide.js";
import { usePixelsPerDay } from "./use-pixels-per-day.js";

type GanttChartProps = {
  timeline: GanttTimeline;
  tasks: ScheduledTask[];
  columns: readonly PluginProjectColumn[];
  projectSlug: string | undefined;
  showTaskRail: boolean;
  isMobile: boolean;
  compact?: boolean;
  railWidthRem: number;
  todayCellRef: RefObject<HTMLDivElement | null>;
  onOpenTask: (taskId: string) => void;
  onShowDate: (date: Date) => void;
};

export function GanttChart({
  timeline,
  tasks,
  columns,
  projectSlug,
  showTaskRail,
  isMobile,
  compact = false,
  railWidthRem,
  todayCellRef,
  onOpenTask,
  onShowDate,
}: GanttChartProps) {
  const t = useT();
  const timelineTrackRef = useRef<HTMLDivElement>(null);
  const pixelsPerDay = usePixelsPerDay(timelineTrackRef, timeline);
  const scrollRef = useRef<HTMLDivElement>(null);
  usePanAndSlide(scrollRef, timeline, pixelsPerDay, onShowDate);
  const railOffsetRem = showTaskRail ? railWidthRem : 0;

  const finalSlugs = useMemo(
    () => new Set(columns.filter((col) => col.isFinal).map((col) => col.slug)),
    [columns],
  );

  return (
    <div
      ref={scrollRef}
      data-testid="gantt-scroll-container"
      className="gantt:min-h-0 gantt:flex-1 gantt:cursor-grab gantt:overflow-auto gantt:overscroll-x-contain gantt:[-webkit-overflow-scrolling:touch] gantt:data-[panning]:cursor-grabbing"
      style={{ scrollPaddingLeft: `${railOffsetRem}rem` }}
    >
      <div className="gantt:relative gantt:min-w-max gantt:touch-pan-x gantt:touch-pan-y">
        <GanttDayHeader
          timeline={timeline}
          showTaskRail={showTaskRail}
          isMobile={isMobile}
          compact={compact}
          railWidthRem={railWidthRem}
          todayCellRef={todayCellRef}
        />

        <div className="gantt:relative">
          <div
            ref={timelineTrackRef}
            className="gantt:pointer-events-none gantt:absolute gantt:inset-y-0 gantt:z-0 gantt:grid"
            style={{
              left: `${railOffsetRem}rem`,
              gridTemplateColumns: timeline.gridTemplateColumns,
              width: `${timeline.timelineMinWidthRem}rem`,
            }}
          >
            {timeline.days.map((day) => {
              const currentDay = isToday(day);
              return (
                <div
                  key={`bg-line-${day.toISOString()}`}
                  className={cn(
                    "gantt:relative gantt:h-full gantt:min-h-0 gantt:border-r gantt:border-border/45",
                    isWeekend(day) && "gantt:bg-muted/20",
                    currentDay && "gantt:bg-primary/[0.03]",
                  )}
                >
                  {currentDay && (
                    <span
                      aria-hidden="true"
                      className="gantt:absolute gantt:inset-y-0 gantt:left-1/2 gantt:w-0.5 gantt:-translate-x-1/2 gantt:bg-primary/55"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="gantt:relative gantt:z-10 gantt:flex gantt:flex-col">
            {tasks.map((task) => (
              <GanttTaskRow
                key={task.id}
                task={task}
                timeline={timeline}
                showTaskRail={showTaskRail}
                railWidthRem={railWidthRem}
                isMobile={isMobile}
                pixelsPerDay={pixelsPerDay}
                projectSlug={projectSlug}
                statusLabel={statusLabel(task.status, columns, t)}
                isFinalColumn={finalSlugs.has(task.status)}
                onOpenTask={onOpenTask}
                onShowDate={onShowDate}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
