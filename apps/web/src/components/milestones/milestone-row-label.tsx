import { ChevronRight, PanelRightOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { milestoneState } from "@/components/timeline/milestone-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { MilestoneWithProgress } from "@/types/milestone";

type MilestoneRowLabelProps = {
  milestone: MilestoneWithProgress;
  expanded: boolean;
  onToggle: () => void;
  /** Opens the milestone's details panel. */
  onOpenDetails: () => void;
};

const STATE_DOT: Record<ReturnType<typeof milestoneState>, string> = {
  open: "border-muted-foreground bg-background",
  completed: "border-emerald-500 bg-emerald-500",
  overdue: "border-red-500 bg-red-500/20",
};

/**
 * A milestone's name in the timeline's left column, with its expander.
 * Clicking the name, or the panel button that shows on hover, opens the
 * milestone's details.
 */
export function MilestoneRowLabel({
  milestone,
  expanded,
  onToggle,
  onOpenDetails,
}: MilestoneRowLabelProps) {
  const { t } = useTranslation();
  const { completed, total } = milestone.progress;

  return (
    <div className="flex h-12 w-full items-center gap-1.5 pr-3 pl-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-expanded={expanded}
        aria-label={t(
          expanded
            ? "tasks:milestones.collapseTasks"
            : "tasks:milestones.expandTasks",
          { name: milestone.name },
        )}
        onClick={onToggle}
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform duration-200 ease-out",
            expanded && "rotate-90",
          )}
        />
      </Button>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 shrink-0 rotate-45 rounded-[1px] border",
          STATE_DOT[milestoneState(milestone)],
        )}
      />
      <button
        type="button"
        onClick={onOpenDetails}
        className="min-w-0 flex-1 truncate rounded-sm py-1 text-left font-medium text-sm text-foreground underline-offset-4 outline-none decoration-muted-foreground/60 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {milestone.name}
      </button>
      {total > 0 ? (
        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
          {completed}/{total}
        </span>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t("tasks:milestones.details.open", {
          name: milestone.name,
        })}
        title={t("tasks:milestones.details.open", { name: milestone.name })}
        onClick={onOpenDetails}
        className="shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/line:opacity-100 focus-visible:opacity-100 hover:text-foreground pointer-coarse:opacity-100"
      >
        <PanelRightOpen aria-hidden="true" />
      </Button>
    </div>
  );
}
