import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { cn } from "@/lib/cn";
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
  /** Starts drawing a "blocks" arrow from this milestone. */
  onConnectStart: (event: React.PointerEvent<HTMLElement>) => void;
  /** This row is where a connection being drawn would land. */
  dropTarget: boolean;
};

/** One milestone on the time axis, with its checkpoints. */
export function MilestoneTimelineRow({
  milestone,
  range,
  zoom,
  canEdit,
  width,
  onToggleTasks,
  onConnectStart,
  dropTarget,
}: MilestoneTimelineRowProps) {
  return (
    // `isolate` keeps the bar's own layers (handles z-20, checkpoints z-30)
    // inside this lane, so they slide under the sticky name column (z-20).
    <div
      data-milestone-id={milestone.id}
      className={cn(
        "group/row relative isolate h-12 border-b border-border/60 transition-colors duration-150",
        dropTarget && "bg-primary/10",
      )}
      style={{ width }}
      onDoubleClick={onToggleTasks}
    >
      <MilestoneTimelineBar
        milestone={milestone}
        range={range}
        zoom={zoom}
        canEdit={canEdit}
        onConnectStart={onConnectStart}
      />
      <MilestoneCheckpointDots
        milestone={milestone}
        range={range}
        zoom={zoom}
      />
    </div>
  );
}
