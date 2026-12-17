import { IterationCw, Milestone, Triangle, UserRoundX } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import {
  formatCycleDateRange,
  formatCycleTitle,
  partitionAssignableCycles,
} from "@/components/cycles/cycle-format";
import { ESTIMATE_SHORTCUT_POINTS } from "@/components/task/task-estimate-popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { getColumnIcon } from "@/lib/column";
import { getInitials } from "@/lib/get-initials";
import { getPriorityLabel, getStatusDisplayLabel } from "@/lib/i18n/domain";
import { resolveLabelColor } from "@/lib/label-color";
import { getPriorityIcon } from "@/lib/priority";
import type { BulkActions } from "./use-bulk-actions";

const PRIORITIES = ["urgent", "high", "medium", "low", "no-priority"];

export function useBulkOptions(actions: BulkActions) {
  const { t } = useTranslation();
  const { columns, members, labels, removableLabels, count, projectId } =
    actions;
  const { data: milestones = [] } = useGetMilestones(projectId);
  const { data: cycleData } = useGetProjectCycles(projectId);

  return useMemo(() => {
    const columnOptions: OptionMenuItem[] = columns.map((column) => ({
      value: column.id,
      label: getStatusDisplayLabel(column.id, column.name),
      icon: getColumnIcon(column.id, column.isFinal, column.icon),
    }));
    const priorityOptions: OptionMenuItem[] = PRIORITIES.map((priority) => ({
      value: priority,
      label: getPriorityLabel(priority),
      icon: getPriorityIcon(priority),
    }));
    const memberOptions: OptionMenuItem[] = [
      {
        value: "unassigned",
        label: t("tasks:assignee.unassigned"),
        icon: <UserRoundX className="size-4 text-muted-foreground" />,
        pinned: true,
      },
      ...members.map((member) => ({
        value: member.id,
        label: member.name || t("common:people.someone"),
        icon: (
          <Avatar className="size-4">
            <AvatarImage src={member.image ?? ""} alt="" />
            <AvatarFallback className="text-[8px]">
              {getInitials(member.name)}
            </AvatarFallback>
          </Avatar>
        ),
      })),
    ];
    const labelOptions: OptionMenuItem[] = labels.map((label) => ({
      value: label.id,
      label: label.name,
      selected: count > 0 && label.assignedCount === count,
      hint:
        count > 1 && label.assignedCount > 0 && label.assignedCount < count
          ? `${label.assignedCount}/${count}`
          : undefined,
      icon: (
        <span
          className="size-2 rounded-full"
          style={{ backgroundColor: resolveLabelColor(label.color) }}
        />
      ),
    }));
    const removableLabelOptions: OptionMenuItem[] = removableLabels.map(
      (label) => ({
        value: label.id,
        label: label.name,
        hint: count > 1 ? String(label.assignedCount) : undefined,
        icon: (
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: resolveLabelColor(label.color) }}
          />
        ),
      }),
    );
    const milestoneOptions: OptionMenuItem[] = [
      {
        value: "none",
        label: t("tasks:milestones.noMilestone"),
        pinned: true,
      },
      ...milestones.map((milestone) => ({
        value: milestone.id,
        label: milestone.name,
        icon: <Milestone className="size-4" />,
      })),
    ];
    const { current: currentCycle, upcoming: upcomingCycles } =
      partitionAssignableCycles(cycleData?.cycles ?? []);
    const cycleFallback = (num: number) =>
      t("tasks:cycles.numberedTitle", { number: num });
    const cycleOptions: OptionMenuItem[] = [
      {
        value: "none",
        label: t("tasks:cycles.noCycle"),
        pinned: true,
      },
      ...(currentCycle
        ? [
            {
              value: currentCycle.id,
              label: `${t("tasks:cycles.current")} · ${formatCycleTitle(currentCycle, cycleFallback)}`,
              hint: formatCycleDateRange(
                currentCycle.startsOn,
                currentCycle.endsOn,
              ),
              icon: <IterationCw className="size-4" />,
            },
          ]
        : []),
      ...upcomingCycles.map((cycle, index) => ({
        value: cycle.id,
        label:
          index === 0
            ? `${t("tasks:cycles.next")} · ${formatCycleTitle(cycle, cycleFallback)}`
            : formatCycleTitle(cycle, cycleFallback),
        hint: formatCycleDateRange(cycle.startsOn, cycle.endsOn),
        icon: <IterationCw className="size-4" />,
      })),
    ];
    const estimateOptions: OptionMenuItem[] = [
      { value: "none", label: t("tasks:estimate.noEstimate") },
      ...ESTIMATE_SHORTCUT_POINTS.map((pts) => ({
        value: String(pts),
        label: t("tasks:estimate.pointsCount", { count: pts }),
        icon: <Triangle className="size-4" />,
      })),
    ];
    return {
      columnOptions,
      priorityOptions,
      milestoneOptions,
      cycleOptions,
      cyclesEnabled: Boolean(cycleData?.settings.enabled),
      estimateOptions,
      memberOptions,
      labelOptions,
      removableLabelOptions,
    };
  }, [
    columns,
    members,
    labels,
    removableLabels,
    count,
    milestones,
    cycleData,
    t,
  ]);
}
