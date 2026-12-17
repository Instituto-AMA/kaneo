import { useTranslation } from "react-i18next";
import { barGeometry } from "@/components/timeline/bar-geometry";
import { parseDate } from "@/components/timeline/parse-date";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { RoadmapProject } from "@/types/milestone";
import { RoadmapMilestoneDiamond } from "./roadmap-milestone-diamond";
import type { RoadmapRowLayout } from "./roadmap-row-layout";

/** A short bar still shows a readable project name above it. */
const NAME_MIN_WIDTH = 160;

type RoadmapProjectRowProps = {
  project: RoadmapProject;
  range: TimelineRange;
  zoom: TimelineZoom;
  layout: RoadmapRowLayout;
  onOpenMilestone: (milestoneId: string) => void;
};

export function RoadmapProjectRow({
  project,
  range,
  zoom,
  layout,
  onOpenMilestone,
}: RoadmapProjectRowProps) {
  const { t } = useTranslation();
  const geometry = barGeometry(
    parseDate(project.startDate),
    parseDate(project.targetDate),
    range,
    zoom,
  );
  const { total, completed } = project.progress;
  const done = total > 0 ? completed / total : 0;
  const nameX = geometry
    ? geometry.kind === "bar"
      ? geometry.x
      : geometry.x - 5
    : 0;

  return (
    <div
      className="relative border-border border-b"
      style={{ height: layout.height }}
    >
      {geometry ? (
        <span
          className="absolute top-1.5 block truncate text-xs font-medium"
          style={{
            left: nameX,
            maxWidth:
              geometry.kind === "bar"
                ? Math.max(geometry.width, NAME_MIN_WIDTH)
                : NAME_MIN_WIDTH,
          }}
        >
          {project.name}
        </span>
      ) : null}
      {geometry?.kind === "bar" ? (
        <span
          className="absolute top-7 block h-5 overflow-hidden rounded-md border border-border bg-muted"
          style={{ left: geometry.x, width: geometry.width }}
        >
          <span
            className="absolute inset-y-0 left-0 bg-foreground/10"
            style={{ width: `${Math.round(done * 100)}%` }}
          />
        </span>
      ) : null}
      {layout.milestones.length ? (
        layout.milestones.map(({ milestone, date, x, lane, labelWidth }) => (
          <RoadmapMilestoneDiamond
            key={milestone.id}
            milestone={milestone}
            date={date}
            x={x}
            lane={lane}
            labelWidth={labelWidth}
            onOpen={() => onOpenMilestone(milestone.id)}
          />
        ))
      ) : project.milestones.length > 0 ? (
        <span className="absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground text-xs">
          {t("tasks:milestones.unscheduledCount", {
            count: project.milestones.length,
          })}
        </span>
      ) : (
        <span className="absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground text-xs">
          {t("workspace:roadmap.noMilestones")}
        </span>
      )}
    </div>
  );
}
