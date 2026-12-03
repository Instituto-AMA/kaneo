import { useT } from "@kaneo/plugin-sdk/web";
import { addDays, format } from "date-fns";
import { ArrowRight } from "lucide-react";
import { GANTT_BAR_STYLES, resolveGanttBarTone } from "./bar-tone.js";
import { cn } from "./cn.js";
import type { ScheduledTask } from "./scheduled-task.js";
import type { GanttTimeline } from "./timeline.js";

type GanttTaskSummaryProps = {
  task: ScheduledTask;
  timeline: GanttTimeline;
  projectSlug: string | undefined;
  statusLabel: string;
  isFinalColumn?: boolean;
  onOpenTask: () => void;
  onShowDate: (date: Date) => void;
};

export function GanttTaskSummary({
  task,
  timeline,
  projectSlug,
  statusLabel,
  isFinalColumn = false,
  onOpenTask,
  onShowDate,
}: GanttTaskSummaryProps) {
  const t = useT();
  const outOfRange =
    task.scheduleEnd < timeline.rangeStart ||
    task.scheduleStart > timeline.rangeEnd;
  const tone = resolveGanttBarTone(
    task.status,
    task.scheduleEnd,
    isFinalColumn,
  );

  return (
    <div className="gantt:sticky gantt:left-0 gantt:z-[11] gantt:flex gantt:h-full gantt:flex-col gantt:justify-center gantt:border-r gantt:border-border/80 gantt:bg-background/95 gantt:backdrop-blur-sm gantt:transition-colors gantt:group-hover/row:bg-muted/30">
      <button
        type="button"
        className="gantt:flex gantt:min-h-[44px] gantt:w-full gantt:min-w-0 gantt:flex-col gantt:items-start gantt:justify-center gantt:gap-1 gantt:px-3 gantt:py-2 gantt:text-left gantt:transition-colors gantt:focus-visible:outline-none gantt:focus-visible:ring-2 gantt:focus-visible:ring-inset gantt:focus-visible:ring-ring gantt:sm:px-3.5"
        onClick={onOpenTask}
      >
        <div className="gantt:flex gantt:w-full gantt:items-center gantt:justify-between gantt:gap-1.5">
          <div className="gantt:flex gantt:min-w-0 gantt:items-center gantt:gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "gantt:size-2 gantt:shrink-0 gantt:rounded-full",
                GANTT_BAR_STYLES[tone].dot,
              )}
            />
            {projectSlug && task.number != null && (
              <span className="gantt:shrink-0 gantt:font-mono gantt:text-[10px] gantt:font-medium gantt:text-muted-foreground">
                {projectSlug}-{task.number}
              </span>
            )}
            <span className="gantt:max-w-[7.5rem] gantt:truncate gantt:rounded-md gantt:border gantt:border-border/70 gantt:bg-muted/50 gantt:px-1.5 gantt:py-px gantt:text-[10px] gantt:font-medium gantt:text-muted-foreground">
              {statusLabel}
            </span>
          </div>
        </div>

        <p
          className={cn(
            "gantt:w-full gantt:line-clamp-1 gantt:text-xs gantt:font-medium gantt:leading-snug gantt:text-foreground",
            tone === "done" && "gantt:text-muted-foreground gantt:line-through",
          )}
        >
          {task.title}
        </p>

        <p className="gantt:w-full gantt:truncate gantt:text-[11px] gantt:leading-tight gantt:text-muted-foreground gantt:tabular-nums">
          {format(task.scheduleStart, "MMM d, yyyy")} -{" "}
          {format(task.scheduleEnd, "MMM d, yyyy")}
          {task.assigneeName ? ` • ${task.assigneeName}` : ""}
        </p>
      </button>
      {outOfRange && (
        <div className="gantt:px-3 gantt:pb-2 gantt:sm:px-3.5">
          <button
            type="button"
            className="gantt:inline-flex gantt:items-center gantt:gap-1 gantt:rounded-md gantt:bg-primary/10 gantt:px-2 gantt:py-0.5 gantt:text-[11px] gantt:font-medium gantt:text-primary gantt:transition-colors gantt:hover:bg-primary/18"
            onClick={() => onShowDate(addDays(task.scheduleStart, -7))}
          >
            <span>{t("showTaskDates")}</span>
            <ArrowRight className="gantt:size-3" />
          </button>
        </div>
      )}
    </div>
  );
}
