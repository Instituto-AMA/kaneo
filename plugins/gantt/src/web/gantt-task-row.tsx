import { GanttTaskBar } from "./gantt-task-bar.js";
import { GanttTaskSummary } from "./gantt-task-summary.js";
import type { ScheduledTask } from "./scheduled-task.js";
import type { GanttTimeline } from "./timeline.js";

type GanttTaskRowProps = {
  task: ScheduledTask;
  timeline: GanttTimeline;
  showTaskRail: boolean;
  railWidthRem: number;
  isMobile: boolean;
  pixelsPerDay: number;
  projectSlug: string | undefined;
  statusLabel: string;
  isFinalColumn?: boolean;
  onOpenTask: (taskId: string) => void;
  onShowDate: (date: Date) => void;
};

export function GanttTaskRow({
  task,
  timeline,
  showTaskRail,
  railWidthRem,
  isMobile,
  pixelsPerDay,
  projectSlug,
  statusLabel,
  isFinalColumn = false,
  onOpenTask,
  onShowDate,
}: GanttTaskRowProps) {
  const openTask = () => onOpenTask(task.id);

  return (
    <div
      className="gantt:group/row gantt:grid gantt:items-stretch gantt:border-b gantt:border-border/60 gantt:transition-colors gantt:hover:bg-muted/20"
      style={{
        gridTemplateColumns: showTaskRail
          ? `${railWidthRem}rem max-content`
          : "max-content",
      }}
    >
      {showTaskRail ? (
        <GanttTaskSummary
          task={task}
          timeline={timeline}
          projectSlug={projectSlug}
          statusLabel={statusLabel}
          isFinalColumn={isFinalColumn}
          onOpenTask={openTask}
          onShowDate={onShowDate}
        />
      ) : null}

      <div
        className="gantt:relative gantt:min-h-13 gantt:shrink-0 gantt:select-none"
        style={{
          minWidth: `${timeline.timelineMinWidthRem}rem`,
        }}
      >
        <GanttTaskBar
          task={task}
          timeline={timeline}
          pixelsPerDay={pixelsPerDay}
          isMobile={isMobile}
          isFinalColumn={isFinalColumn}
          onOpenTask={openTask}
        />
      </div>
    </div>
  );
}
