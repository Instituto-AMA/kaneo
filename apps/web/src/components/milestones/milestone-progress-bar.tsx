import { useTranslation } from "react-i18next";
import { Progress } from "@/components/ui/progress";
import type { MilestoneProgress } from "@/types/milestone";

type MilestoneProgressBarProps = {
  progress: MilestoneProgress;
};

export function MilestoneProgressBar({ progress }: MilestoneProgressBarProps) {
  const { t } = useTranslation();
  const { total, completed, planned, canceled } = progress;
  const percentage = total > 0 ? (completed / total) * 100 : 0;

  const progressLabel = t("tasks:milestones.progress", { completed, total });

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Progress
        value={percentage}
        aria-label={progressLabel}
        className="h-1.5 w-full"
      />
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="tabular-nums">{progressLabel}</span>
        {planned > 0 ? (
          <span className="tabular-nums">
            {t("tasks:milestones.plannedCount", { count: planned })}
          </span>
        ) : null}
        {canceled > 0 ? (
          <span className="tabular-nums">
            {t("tasks:milestones.canceledCount", { count: canceled })}
          </span>
        ) : null}
      </div>
    </div>
  );
}
