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
import { RoadmapMilestoneDiamond } from "./roadmap-milestone-diamond";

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
    );

  return (
    <div className="relative h-16 border-border border-b">
      {geometry?.kind === "bar" ? (
        <>
          <span
            className="absolute top-2 block truncate text-xs font-medium"
            style={{ left: geometry.x, maxWidth: geometry.width }}
          >
            {project.name}
          </span>
          <span
            className="absolute top-10 block h-5 rounded-md border border-border bg-muted"
            style={{ left: geometry.x, width: geometry.width }}
          />
        </>
      ) : null}
      {geometry?.kind === "diamond" ? (
        <span
          className="absolute top-10 size-2.5 rotate-45 rounded-[1px] border border-border bg-muted"
          style={{ left: geometry.x }}
        />
      ) : null}
      {milestones.length ? (
        milestones.map(({ milestone, date }) => (
          <RoadmapMilestoneDiamond
            key={milestone.id}
            milestone={milestone}
            date={date}
            x={dateToX(date, range, zoom) + PIXELS_PER_DAY[zoom] / 2}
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
