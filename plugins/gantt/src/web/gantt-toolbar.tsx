import { Button } from "@kaneo/plugin-sdk/ui";
import { useT } from "@kaneo/plugin-sdk/web";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn.js";
import { GanttPeriodNav } from "./gantt-period-nav.js";
import type { GanttTimeline } from "./timeline.js";

export type GanttZoom = "compact" | "normal" | "wide";

type GanttToolbarProps = {
  timeline: GanttTimeline | null;
  onShowDate: (date: Date) => void;
  canJumpToToday: boolean;
  onJumpToToday: () => void;
  showTaskRail: boolean;
  onToggleTaskRail: () => void;
  zoom?: GanttZoom;
  onZoomChange?: (zoom: GanttZoom) => void;
};

export function GanttToolbar({
  timeline,
  onShowDate,
  canJumpToToday,
  onJumpToToday,
  showTaskRail,
  onToggleTaskRail,
  zoom = "normal",
  onZoomChange,
}: GanttToolbarProps) {
  const t = useT();

  const zoomOptions: { id: GanttZoom; label: string }[] = [
    { id: "compact", label: t("zoomCompact") },
    { id: "normal", label: t("zoomNormal") },
    { id: "wide", label: t("zoomWide") },
  ];

  return (
    <div className="gantt:border-b gantt:border-border/80 gantt:bg-background/95 gantt:px-3 gantt:py-2 gantt:sm:px-4">
      <h1 className="gantt:sr-only">{t("title")}</h1>
      <div className="gantt:flex gantt:flex-wrap gantt:items-center gantt:justify-between gantt:gap-2">
        <div className="gantt:flex gantt:flex-wrap gantt:items-center gantt:gap-2">
          {timeline && (
            <GanttPeriodNav timeline={timeline} onShowDate={onShowDate} />
          )}

          <Button
            variant="outline"
            size="xs"
            className="gantt:h-8 gantt:touch-manipulation gantt:gap-1.5 gantt:rounded-lg gantt:px-2.5"
            aria-label={t("jumpToToday")}
            onClick={onJumpToToday}
            disabled={!canJumpToToday}
          >
            <Calendar className="gantt:size-3.5" />
            <span className="gantt:hidden gantt:sm:inline">
              {t("jumpToToday")}
            </span>
          </Button>

          <Button
            variant="outline"
            size="xs"
            className="gantt:h-8 gantt:touch-manipulation gantt:rounded-lg gantt:sm:hidden"
            aria-pressed={showTaskRail}
            onClick={onToggleTaskRail}
          >
            {showTaskRail ? (
              <ChevronLeft className="gantt:size-3.5" />
            ) : (
              <ChevronRight className="gantt:size-3.5" />
            )}
            {showTaskRail ? t("hideTasks") : t("showTasks")}
          </Button>
        </div>

        {onZoomChange && (
          <div
            role="group"
            aria-label={t("zoomLabel")}
            className="gantt:hidden gantt:items-center gantt:rounded-lg gantt:border gantt:border-border/80 gantt:bg-muted/30 gantt:p-0.5 gantt:text-xs gantt:sm:inline-flex"
          >
            {zoomOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={zoom === option.id}
                onClick={() => onZoomChange(option.id)}
                className={cn(
                  "gantt:h-6 gantt:rounded-md gantt:px-2.5 gantt:text-xs gantt:font-medium gantt:transition-colors",
                  zoom === option.id
                    ? "gantt:bg-background gantt:text-foreground gantt:shadow-2xs"
                    : "gantt:text-muted-foreground gantt:hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
