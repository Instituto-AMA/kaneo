import { CalendarOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import type { CycleWithProgress } from "@/types/cycle";
import { computeBreakdownPercent } from "./burnup-math";
import {
  formatCycleDateRange,
  formatCycleTitle,
  partitionProjectCycles,
} from "./cycle-format";
import { CycleProgressRing } from "./cycle-progress-ring";

type CycleListProps = {
  cycles: CycleWithProgress[];
  selectedCycleId: string | undefined;
  onSelectCycle: (cycleId: string) => void;
};

export function CycleList({
  cycles,
  selectedCycleId,
  onSelectCycle,
}: CycleListProps) {
  const { t } = useTranslation();
  const { current, upcoming, closed } = partitionProjectCycles(cycles);
  const fallback = (num: number) =>
    t("tasks:cycles.numberedTitle", { number: num });

  const renderGroup = (label: string, items: CycleWithProgress[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-3 last:mb-0">
        <div className="px-2.5 pb-1 font-medium text-[11px] text-muted-foreground">
          {label}
        </div>
        <div className="flex flex-col gap-0.5">
          {items.map((cycle) => {
            const pct = computeBreakdownPercent(cycle.progress);
            const active = cycle.id === selectedCycleId;
            return (
              <button
                key={cycle.id}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelectCycle(cycle.id)}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-md px-2.5 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-accent text-foreground"
                    : "text-foreground/90 hover:bg-accent/50",
                )}
              >
                <div className="flex items-center gap-2">
                  {cycle.isOff ? (
                    <CalendarOff className="size-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <CycleProgressRing percent={pct} />
                  )}
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate font-medium text-[13px]",
                      cycle.isOff && "text-muted-foreground",
                    )}
                  >
                    {formatCycleTitle(cycle, fallback)}
                  </span>
                  {cycle.isOff ? (
                    <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-medium text-[10px] text-muted-foreground">
                      {t("tasks:cycles.offBadge")}
                    </span>
                  ) : (
                    <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                      {pct}%
                    </span>
                  )}
                </div>
                <span className="ps-5.5 text-[11px] text-muted-foreground">
                  {formatCycleDateRange(cycle.startsOn, cycle.endsOn)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <aside
      aria-label={t("tasks:cycles.listLabel")}
      className="w-full shrink-0 border-border/80 border-b p-2.5 md:w-64 md:overflow-y-auto md:border-r md:border-b-0"
    >
      {current && renderGroup(t("tasks:cycles.groupCurrent"), [current])}
      {renderGroup(t("tasks:cycles.groupUpcoming"), upcoming)}
      {renderGroup(t("tasks:cycles.groupPrevious"), closed)}
    </aside>
  );
}
