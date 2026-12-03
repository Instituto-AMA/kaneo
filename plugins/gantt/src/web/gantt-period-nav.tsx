import { Button } from "@kaneo/plugin-sdk/ui";
import { useT } from "@kaneo/plugin-sdk/web";
import { addDays, format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  GANTT_WINDOW_DAYS,
  type GanttTimeline,
  parseTaskDate,
} from "./timeline.js";

type GanttPeriodNavProps = {
  timeline: GanttTimeline;
  onShowDate: (date: Date) => void;
};

export function GanttPeriodNav({ timeline, onShowDate }: GanttPeriodNavProps) {
  const t = useT();

  return (
    <div className="gantt:inline-flex gantt:items-center gantt:rounded-lg gantt:border gantt:border-border/80 gantt:bg-background gantt:p-0.5 gantt:shadow-2xs">
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t("previousPeriod")}
        disabled={!timeline.hasPrevious}
        onClick={() =>
          onShowDate(addDays(timeline.rangeStart, -GANTT_WINDOW_DAYS))
        }
        className="gantt:size-7 gantt:rounded-md"
      >
        <ChevronLeft className="gantt:size-3.5" />
      </Button>
      <div className="gantt:flex gantt:items-center gantt:gap-1.5 gantt:px-2">
        <input
          type="date"
          aria-label={t("periodStart")}
          className="gantt:h-7 gantt:min-w-0 gantt:bg-transparent gantt:text-xs gantt:font-medium gantt:text-foreground gantt:tabular-nums gantt:outline-none"
          min={format(timeline.minimumStart, "yyyy-MM-dd")}
          max={format(timeline.maximumStart, "yyyy-MM-dd")}
          value={format(timeline.rangeStart, "yyyy-MM-dd")}
          onChange={(event) => {
            const date = parseTaskDate(event.target.value);
            if (date) onShowDate(date);
          }}
        />
        <span className="gantt:hidden gantt:text-xs gantt:text-muted-foreground gantt:tabular-nums gantt:sm:inline">
          – {format(timeline.rangeEnd, "MMM d, yyyy")}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t("nextPeriod")}
        disabled={!timeline.hasNext}
        onClick={() =>
          onShowDate(addDays(timeline.rangeStart, GANTT_WINDOW_DAYS))
        }
        className="gantt:size-7 gantt:rounded-md"
      >
        <ChevronRight className="gantt:size-3.5" />
      </Button>
    </div>
  );
}
