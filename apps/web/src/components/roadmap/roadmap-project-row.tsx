import { useTranslation } from "react-i18next";
import { barGeometry } from "@/components/timeline/bar-geometry";
import { parseDate } from "@/components/timeline/parse-date";
import {
  dateToX,
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress, RoadmapProject } from "@/types/milestone";
import { milestoneLabelWidths } from "./milestone-label-widths";
import { RoadmapMilestoneDiamond } from "./roadmap-milestone-diamond";

/** A short bar still shows a readable project name above it. */
const NAME_MIN_WIDTH = 160;

type RoadmapProjectRowProps = {
  project: RoadmapProject;
  range: TimelineRange;
  zoom: TimelineZoom;
};

export function RoadmapProjectRow({
  project,
  range,
  zoom,
}: RoadmapProjectRowProps) {
  const { t } = useTranslation();
  const geometry = barGeometry(
    parseDate(project.startDate),
    parseDate(project.targetDate),
    range,
    zoom,
  );
  const milestones = project.milestones
    .map((milestone) => ({
      milestone,
      date: parseDate(milestone.targetDate) ?? parseDate(milestone.startDate),
    }))
    .filter(
      (entry): entry is { milestone: MilestoneWithProgress; date: Date } =>
        entry.date !== null,
    )
    .map((entry) => ({
      ...entry,
      x: dateToX(entry.date, range, zoom) + PIXELS_PER_DAY[zoom] / 2,
    }));
  const labelWidths = milestoneLabelWidths(milestones.map(({ x }) => x));
  const { total, completed } = project.progress;
  const done = total > 0 ? completed / total : 0;
  const nameX = geometry
    ? geometry.kind === "bar"
      ? geometry.x
      : geometry.x - 5
    : 0;

  return (
    <div className="relative h-16 border-border border-b">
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
      {milestones.length ? (
        milestones.map(({ milestone, date, x }, index) => (
          <RoadmapMilestoneDiamond
            key={milestone.id}
            milestone={milestone}
            date={date}
            x={x}
            labelWidth={labelWidths[index] ?? null}
          />
        ))
      ) : (
        <span className="absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground text-xs">
          {t("workspace:roadmap.noMilestones")}
        </span>
      )}
    </div>
  );
}
