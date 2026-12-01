import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress } from "@/types/milestone";
import { MilestoneCheckpointDots } from "./milestone-checkpoint-dots";
import { MilestoneTimelineBar } from "./milestone-timeline-bar";

type MilestoneTimelineRowProps = {
  milestone: MilestoneWithProgress;
  range: TimelineRange;
  zoom: TimelineZoom;
  canEdit: boolean;
  width: number;
  /** Double-clicking the row shows or hides the milestone's dated tasks. */
  onToggleTasks: () => void;
};

/** One milestone on the time axis, with its checkpoints. */
export function MilestoneTimelineRow({
  milestone,
  range,
  zoom,
  canEdit,
  width,
  onToggleTasks,
}: MilestoneTimelineRowProps) {
  return (
    <div
      className="relative h-12 border-b border-border/60"
      style={{ width }}
      onDoubleClick={onToggleTasks}
    >
      <MilestoneTimelineBar
        milestone={milestone}
        range={range}
        zoom={zoom}
        canEdit={canEdit}
      />
      <MilestoneCheckpointDots
        milestone={milestone}
        range={range}
        zoom={zoom}
      />
    </div>
  );
}
