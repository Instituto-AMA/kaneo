import { Milestone, Tag, UserRound } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/get-initials";
import { getPriorityLabel } from "@/lib/i18n/domain";
import { resolveLabelColor } from "@/lib/label-color";
import { getPriorityIcon } from "@/lib/priority";
import type { CycleBreakdownItem, CycleReport } from "@/types/cycle";
import { computeBreakdownPercent } from "./burnup-math";

type BreakdownTab = "assignees" | "priorities" | "milestones" | "labels";

type CycleBreakdownProps = {
  breakdown: CycleReport["breakdown"];
};

export function CycleBreakdown({ breakdown }: CycleBreakdownProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<BreakdownTab>("assignees");

  const tabs: { id: BreakdownTab; label: string }[] = [
    { id: "assignees", label: t("tasks:cycles.breakdown.assignees") },
    { id: "priorities", label: t("tasks:cycles.breakdown.priorities") },
    { id: "milestones", label: t("tasks:cycles.breakdown.milestones") },
    { id: "labels", label: t("tasks:cycles.breakdown.labels") },
  ];

  const items = breakdown[tab];

  const renderLeading = (item: CycleBreakdownItem) => {
    if (tab === "assignees") {
      if (item.key === "__unassigned__") {
        return <UserRound className="size-4 shrink-0 text-muted-foreground" />;
      }
      return (
        <Avatar className="size-4 shrink-0">
          <AvatarImage src={item.image ?? ""} alt="" />
          <AvatarFallback className="text-[8px]">
            {getInitials(item.label)}
          </AvatarFallback>
        </Avatar>
      );
    }
    if (tab === "priorities") {
      return (
        <span className="inline-flex size-4 shrink-0 items-center justify-center">
          {getPriorityIcon(item.key)}
        </span>
      );
    }
    if (tab === "milestones") {
      return <Milestone className="size-3.5 shrink-0 text-muted-foreground" />;
    }
    if (item.key === "__unlabeled__") {
      return <Tag className="size-3.5 shrink-0 text-muted-foreground" />;
    }
    return (
      <span
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: resolveLabelColor(item.color ?? "gray") }}
      />
    );
  };

  const formatRowLabel = (item: CycleBreakdownItem) => {
    if (tab === "assignees" && item.key === "__unassigned__") {
      return t("tasks:popover.assignee.unassigned");
    }
    if (tab === "priorities") {
      return getPriorityLabel(item.key);
    }
    if (tab === "milestones" && item.key === "__none__") {
      return t("tasks:milestones.noMilestone");
    }
    if (tab === "labels" && item.key === "__unlabeled__") {
      return t("tasks:cycles.breakdown.unlabeled");
    }
    return item.label || t("common:people.unknown");
  };

  return (
    <section className="flex flex-col gap-3 border-border/70 border-t py-4">
      <div
        role="tablist"
        aria-label={t("tasks:cycles.breakdown.title")}
        className="flex flex-wrap items-center gap-1"
      >
        {tabs.map((entry) => {
          const active = tab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(entry.id)}
              className={cn(
                "h-7 rounded-md px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <p className="py-2 text-muted-foreground text-xs">
          {t("tasks:cycles.noTasks")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => {
            const pct = computeBreakdownPercent(item);
            return (
              <div
                key={item.key}
                className="grid grid-cols-[minmax(0,180px)_1fr_auto] items-center gap-3 text-[13px]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {renderLeading(item)}
                  <span className="truncate text-foreground">
                    {formatRowLabel(item)}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={formatRowLabel(item)}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15"
                >
                  {pct > 0 && (
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </div>

                <div className="shrink-0 text-right text-muted-foreground text-xs tabular-nums">
                  <span className="font-medium text-foreground">
                    {t("tasks:cycles.breakdown.pointsProgress", {
                      completed: item.completedPoints,
                      scope: item.scopePoints,
                    })}
                  </span>{" "}
                  · {item.completedCount}/{item.scopeCount}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
