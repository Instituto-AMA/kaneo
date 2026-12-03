import { useT } from "@kaneo/plugin-sdk/web";
import { format, isSameMonth, isToday, isWeekend } from "date-fns";
import type { RefObject } from "react";
import { cn } from "./cn.js";
import type { GanttTimeline } from "./timeline.js";

type GanttDayHeaderProps = {
  timeline: GanttTimeline;
  showTaskRail: boolean;
  isMobile: boolean;
  railWidthRem: number;
  compact?: boolean;
  todayCellRef: RefObject<HTMLDivElement | null>;
};

export function GanttDayHeader({
  timeline,
  showTaskRail,
  railWidthRem,
  compact = false,
  todayCellRef,
}: GanttDayHeaderProps) {
  const t = useT();

  return (
    <div className="gantt:sticky gantt:top-0 gantt:z-20 gantt:flex gantt:border-b gantt:border-border/80 gantt:bg-background/95 gantt:backdrop-blur-md">
      {showTaskRail ? (
        <div
          className="gantt:sticky gantt:left-0 gantt:z-30 gantt:flex gantt:shrink-0 gantt:items-end gantt:border-r gantt:border-border/80 gantt:bg-background/95 gantt:px-3 gantt:py-2 gantt:backdrop-blur-md gantt:sm:px-4"
          style={{
            width: `${railWidthRem}rem`,
          }}
        >
          <p className="gantt:text-[11px] gantt:font-semibold gantt:uppercase gantt:tracking-wider gantt:text-muted-foreground">
            {t("taskHeader")}
          </p>
        </div>
      ) : null}
      <div
        className="gantt:grid gantt:shrink-0"
        style={{
          gridTemplateColumns: timeline.gridTemplateColumns,
          minWidth: `${timeline.timelineMinWidthRem}rem`,
        }}
      >
        {timeline.days.map((day, index) => {
          const showMonth =
            index === 0 || !isSameMonth(day, timeline.days[index - 1] ?? day);
          const isCurrentDay = isToday(day);
          const weekend = isWeekend(day);

          return (
            <div
              key={day.toISOString()}
              ref={isCurrentDay ? todayCellRef : undefined}
              className={cn(
                "gantt:relative gantt:flex gantt:flex-col gantt:items-center gantt:justify-end gantt:border-r gantt:border-border/50 gantt:px-0.5 gantt:pt-1.5 gantt:pb-1.5 gantt:text-center",
                weekend && "gantt:bg-muted/25",
                isCurrentDay && "gantt:bg-primary/[0.04]",
              )}
            >
              <div className="gantt:h-3.5 gantt:w-full gantt:overflow-visible gantt:text-left gantt:pl-1 gantt:text-[10px] gantt:font-semibold gantt:uppercase gantt:tracking-wider gantt:text-muted-foreground">
                {showMonth ? (
                  <span className="gantt:whitespace-nowrap">
                    {format(day, "MMM yyyy")}
                  </span>
                ) : null}
              </div>
              {!compact && (
                <div
                  className={cn(
                    "gantt:text-[9px] gantt:font-medium gantt:uppercase gantt:leading-tight",
                    weekend
                      ? "gantt:text-muted-foreground/55"
                      : "gantt:text-muted-foreground/80",
                  )}
                >
                  {format(day, "EEEEE")}
                </div>
              )}
              <div
                className={cn(
                  "gantt:mt-0.5 gantt:mx-auto gantt:flex gantt:size-5 gantt:items-center gantt:justify-center gantt:rounded-full gantt:text-[11px] gantt:font-semibold gantt:tabular-nums",
                  isCurrentDay
                    ? "gantt:bg-primary gantt:text-primary-foreground gantt:shadow-xs"
                    : weekend
                      ? "gantt:text-muted-foreground/70"
                      : "gantt:text-foreground/90",
                )}
              >
                {format(day, "d")}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
