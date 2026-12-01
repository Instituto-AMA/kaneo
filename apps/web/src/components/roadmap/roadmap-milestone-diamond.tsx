import { useTranslation } from "react-i18next";
import { milestoneState } from "@/components/timeline/milestone-state";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";
import type { MilestoneWithProgress } from "@/types/milestone";
import { ROADMAP_LANE_HEIGHT, ROADMAP_LANES_TOP } from "./roadmap-row-layout";

type RoadmapMilestoneDiamondProps = {
  milestone: MilestoneWithProgress;
  date: Date;
  x: number;
  /** Lane under the project bar; close milestones take separate lanes. */
  lane: number;
  /** Width kept for the name to the right of the diamond. */
  labelWidth: number;
  /** Opens the milestone's details panel. */
  onOpen: () => void;
};

/** Bottom of the project bar (top-7 + h-5): the marks hang from it. */
const BAR_BOTTOM_Y = 48;

export function RoadmapMilestoneDiamond({
  milestone,
  date,
  x,
  lane,
  labelWidth,
  onOpen,
}: RoadmapMilestoneDiamondProps) {
  const { t } = useTranslation();
  const state = milestoneState(milestone);
  const title = `${milestone.name} · ${t("tasks:milestones.due", {
    date: formatDateMedium(date),
  })}`;
  const centerY =
    ROADMAP_LANES_TOP + lane * ROADMAP_LANE_HEIGHT + ROADMAP_LANE_HEIGHT / 2;

  return (
    <>
      {/* A hairline from the project bar down to the diamond ties each lane
          back to its date on the bar. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute w-px bg-border"
        style={{ left: x, top: BAR_BOTTOM_Y, height: centerY - BAR_BOTTOM_Y }}
      />
      {/* The zero-size box is the anchor: the diamond sits on the date and the
          name runs to its right. */}
      <div className="absolute z-10 h-0 w-0" style={{ left: x, top: centerY }}>
        {/* Diamond and name together are one target that opens the
            milestone; it starts at the diamond's left edge. */}
        <button
          type="button"
          aria-label={title}
          title={title}
          onClick={onOpen}
          onDoubleClick={(event) => event.stopPropagation()}
          className="peer absolute -left-2 h-4 -translate-y-1/2 cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ width: labelWidth + 20 }}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute size-2.5 transition-transform duration-150 peer-hover:scale-125 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px] border",
            state === "completed" && "border-emerald-500 bg-emerald-500",
            state === "overdue" && "border-red-500 bg-red-500/20",
            state === "open" && "border-muted-foreground bg-background",
          )}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 -translate-y-1/2 truncate whitespace-nowrap text-[10px] leading-3 text-muted-foreground transition-colors duration-150 peer-hover:text-foreground peer-hover:underline peer-focus-visible:text-foreground"
          style={{ maxWidth: labelWidth }}
        >
          {milestone.name}
        </span>
      </div>
    </>
  );
}
