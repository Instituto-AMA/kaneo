import { useTranslation } from "react-i18next";
import type { CycleWithProgress } from "@/types/cycle";

type CycleStatsProps = {
  cycle: CycleWithProgress;
};

function pct(
  partPoints: number,
  scopePoints: number,
  partCount: number,
  scopeCount: number,
): number {
  if (scopePoints > 0) {
    return Math.round((partPoints / scopePoints) * 100);
  }
  if (scopeCount > 0) {
    return Math.round((partCount / scopeCount) * 100);
  }
  return 0;
}

export function CycleStats({ cycle }: CycleStatsProps) {
  const { t } = useTranslation();
  const { progress } = cycle;

  const startedPct = pct(
    progress.startedPoints,
    progress.scopePoints,
    progress.startedCount,
    progress.scopeCount,
  );
  const completedPct = pct(
    progress.completedPoints,
    progress.scopePoints,
    progress.completedCount,
    progress.scopeCount,
  );
  const carriedPct = pct(
    progress.carriedOverPoints,
    progress.scopePoints,
    progress.carriedOverCount,
    progress.scopeCount,
  );

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-border/70 border-b py-3 text-[13px]">
      <div className="flex items-baseline gap-1.5">
        <span className="text-muted-foreground">
          {t("tasks:cycles.stats.scope")}
        </span>
        <span className="font-semibold text-foreground">
          {t("tasks:estimate.pointsShort", { count: progress.scopePoints })}
        </span>
        <span className="text-muted-foreground text-xs">
          ({progress.scopeCount})
        </span>
      </div>

      {cycle.status !== "closed" && (
        <div className="flex items-baseline gap-1.5">
          <span className="text-muted-foreground">
            {t("tasks:cycles.stats.started")}
          </span>
          <span className="font-semibold text-foreground">
            {t("tasks:estimate.pointsShort", { count: progress.startedPoints })}
          </span>
          <span className="text-muted-foreground text-xs">{startedPct}%</span>
        </div>
      )}

      <div className="flex items-baseline gap-1.5">
        <span className="text-muted-foreground">
          {t("tasks:cycles.stats.completed")}
        </span>
        <span className="font-semibold text-foreground">
          {t("tasks:estimate.pointsShort", { count: progress.completedPoints })}
        </span>
        <span className="text-muted-foreground text-xs">{completedPct}%</span>
      </div>

      {cycle.status === "closed" && (
        <div className="flex items-baseline gap-1.5">
          <span className="text-muted-foreground">
            {t("tasks:cycles.stats.carriedOver")}
          </span>
          <span className="font-semibold text-foreground">
            {t("tasks:estimate.pointsShort", {
              count: progress.carriedOverPoints,
            })}
          </span>
          <span className="text-muted-foreground text-xs">{carriedPct}%</span>
        </div>
      )}

      {progress.unestimatedCount > 0 && (
        <span className="ms-auto text-muted-foreground text-xs">
          {t("tasks:cycles.stats.unestimatedCount", {
            count: progress.unestimatedCount,
          })}
        </span>
      )}
    </div>
  );
}
