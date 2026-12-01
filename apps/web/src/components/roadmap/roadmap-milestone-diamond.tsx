import { useTranslation } from "react-i18next";
import { milestoneState } from "@/components/timeline/milestone-state";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";
import type { MilestoneWithProgress } from "@/types/milestone";

type RoadmapMilestoneDiamondProps = {
  milestone: MilestoneWithProgress;
  date: Date;
  x: number;
  /** Room for the name under the diamond; null leaves it to the tooltip. */
  labelWidth: number | null;
};

/** Vertical centre of the project bar (top-7 + half of h-5): the diamonds sit on it. */
const BAR_CENTER_Y = 38;

export function RoadmapMilestoneDiamond({
  milestone,
  date,
  x,
  labelWidth,
}: RoadmapMilestoneDiamondProps) {
  const { t } = useTranslation();
  const state = milestoneState(milestone);
  const title = `${milestone.name} · ${t("tasks:milestones.due", {
    date: formatDateMedium(date),
  })}`;

  return (
    // The zero-size box is the anchor: the diamond sits on the date, on the
    // project bar, and the name hangs under it.
    <div
      className="absolute z-10 h-0 w-0"
      style={{ left: x, top: BAR_CENTER_Y }}
    >
      <span
        role="img"
        aria-label={title}
        title={title}
        className={cn(
          "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px] border",
          state === "completed" && "border-emerald-500 bg-emerald-500",
          state === "overdue" && "border-red-500 bg-red-500/20",
          state === "open" && "border-muted-foreground bg-background",
        )}
      />
      {labelWidth !== null ? (
        <span
          aria-hidden="true"
          className="absolute top-3 -left-1.5 truncate text-[10px] leading-3 text-muted-foreground"
          style={{ maxWidth: labelWidth }}
        >
          {milestone.name}
        </span>
      ) : null}
    </div>
  );
}
