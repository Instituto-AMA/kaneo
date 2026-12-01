import type { MilestoneWithProgress } from "@/types/milestone";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { MilestoneTimelineBar } from "./milestone-timeline-bar";

type MilestoneTimelineRowProps = {
  milestone: MilestoneWithProgress;
  range: TimelineRange;
  zoom: TimelineZoom;
  canEdit: boolean;
  width: number;
};

/** One milestone on the time axis. */
export function MilestoneTimelineRow({
  milestone,
  range,
  zoom,
  canEdit,
  width,
}: MilestoneTimelineRowProps) {
  return (
    <div className="relative h-12 border-b border-border/60" style={{ width }}>
      <MilestoneTimelineBar
        milestone={milestone}
        range={range}
        zoom={zoom}
        canEdit={canEdit}
      />
    </div>
  );
}
