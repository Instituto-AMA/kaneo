import { parseDate } from "@/components/timeline/parse-date";
import {
  dateToX,
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress, RoadmapProject } from "@/types/milestone";
import { packMilestoneLanes } from "./milestone-lanes";

/** Height of a project row with no milestone lanes. */
export const ROADMAP_BASE_ROW_HEIGHT = 64;
/** Top of the first milestone lane, just under the project bar. */
export const ROADMAP_LANES_TOP = 54;
/** Height of one milestone lane. */
export const ROADMAP_LANE_HEIGHT = 18;
/** Space under the last lane. */
const LANES_BOTTOM_PADDING = 8;
/** Longest a milestone name grows before it is cut with an ellipsis. */
export const MAX_MILESTONE_LABEL_WIDTH = 180;
/** Width of one character of the 10px label, rounded up for capitals. */
const LABEL_CHAR_WIDTH = 6.5;
/** Slack so a short name in capitals, such as "CRM", is never cut. */
const LABEL_SLACK = 6;

export type RoadmapMilestoneSlot = {
  milestone: MilestoneWithProgress;
  date: Date;
  x: number;
  lane: number;
  labelWidth: number;
};

export type RoadmapRowLayout = {
  milestones: RoadmapMilestoneSlot[];
  height: number;
};

export function milestoneLabelWidth(name: string): number {
  return Math.min(
    MAX_MILESTONE_LABEL_WIDTH,
    Math.ceil(name.length * LABEL_CHAR_WIDTH + LABEL_SLACK),
  );
}

/**
 * Where each milestone of a project sits on the roadmap: its diamond on its
 * date, in a lane under the project bar, and how tall the row grows to hold
 * every lane.
 */
export function roadmapRowLayout(
  project: RoadmapProject,
  range: TimelineRange,
  zoom: TimelineZoom,
): RoadmapRowLayout {
  const dated = project.milestones.flatMap((milestone) => {
    const date =
      parseDate(milestone.targetDate) ?? parseDate(milestone.startDate);
    if (!date) return [];
    return [
      {
        milestone,
        date,
        x: dateToX(date, range, zoom) + PIXELS_PER_DAY[zoom] / 2,
        labelWidth: milestoneLabelWidth(milestone.name),
      },
    ];
  });
  const { lanes, laneCount } = packMilestoneLanes(dated);

  return {
    milestones: dated.map((slot, index) => ({
      ...slot,
      lane: lanes[index] ?? 0,
    })),
    height:
      laneCount === 0
        ? ROADMAP_BASE_ROW_HEIGHT
        : Math.max(
            ROADMAP_BASE_ROW_HEIGHT,
            ROADMAP_LANES_TOP +
              laneCount * ROADMAP_LANE_HEIGHT +
              LANES_BOTTOM_PADDING,
          ),
  };
}
