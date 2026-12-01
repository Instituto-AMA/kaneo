import { useTranslation } from "react-i18next";
import { milestoneState } from "@/components/timeline/milestone-state";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";
import type { MilestoneWithProgress } from "@/types/milestone";

type RoadmapMilestoneDiamondProps = {
  milestone: MilestoneWithProgress;
  date: Date;
  x: number;
};

export function RoadmapMilestoneDiamond({
  milestone,
  date,
  x,
}: RoadmapMilestoneDiamondProps) {
  const { t } = useTranslation();
  const state = milestoneState(milestone);

  return (
    // The zero-size box is the anchor: the diamond sits on the date and the
    // label hangs under it.
    <div className="absolute top-3 h-0 w-0" style={{ left: x }}>
      <span
        className={cn(
          "absolute -translate-x-1/2 -translate-y-1/2 size-2.5 rotate-45 rounded-[1px] border",
          state === "completed" && "border-emerald-500 bg-emerald-500",
          state === "overdue" && "border-red-500 bg-red-500/20",
          state === "open" && "border-muted-foreground bg-background",
        )}
        title={t("tasks:milestones.due", { date: formatDateMedium(date) })}
      />
      <span className="absolute top-3 left-0 w-40 -translate-x-1/2 truncate text-center text-[11px] text-muted-foreground">
        {milestone.name}
      </span>
    </div>
  );
}
