import { useMemo } from "react";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { RoadmapProject } from "@/types/milestone";
import { ROADMAP_LABEL_WIDTH } from "./roadmap-label-width";
import { RoadmapProjectLabel } from "./roadmap-project-label";
import { RoadmapProjectRow } from "./roadmap-project-row";
import { RoadmapProjectTasks } from "./roadmap-project-tasks";
import { roadmapRowLayout } from "./roadmap-row-layout";

type RoadmapProjectGroupProps = {
  project: RoadmapProject;
  range: TimelineRange;
  zoom: TimelineZoom;
  width: number;
  expanded: boolean;
  onToggle: () => void;
  onOpenTask: (projectId: string, taskId: string) => void;
  onOpenDetails: () => void;
  onOpenMilestone: (milestoneId: string) => void;
};

/**
 * A project on the roadmap: its name on the left, its bar and milestones on
 * the right, and its dated tasks under it while expanded.
 */
export function RoadmapProjectGroup({
  project,
  range,
  zoom,
  width,
  expanded,
  onToggle,
  onOpenTask,
  onOpenDetails,
  onOpenMilestone,
}: RoadmapProjectGroupProps) {
  const layout = useMemo(
    () => roadmapRowLayout(project, range, zoom),
    [project, range, zoom],
  );

  return (
    <>
      <div className="flex">
        <div
          className="sticky left-0 z-20 shrink-0 cursor-default border-border border-r border-b bg-background"
          style={{ width: ROADMAP_LABEL_WIDTH, height: layout.height }}
        >
          <RoadmapProjectLabel
            project={project}
            expanded={expanded}
            onToggle={onToggle}
            onOpenDetails={onOpenDetails}
          />
        </div>
        <div style={{ width }} onDoubleClick={onToggle}>
          <RoadmapProjectRow
            project={project}
            range={range}
            zoom={zoom}
            layout={layout}
            onOpenMilestone={onOpenMilestone}
          />
        </div>
      </div>
      {expanded ? (
        <RoadmapProjectTasks
          project={project}
          range={range}
          zoom={zoom}
          width={width}
          onOpenTask={onOpenTask}
        />
      ) : null}
    </>
  );
}
