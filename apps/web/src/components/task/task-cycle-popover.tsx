import { IterationCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import {
  formatCycleDateRange,
  formatCycleTitle,
  partitionAssignableCycles,
} from "@/components/cycles/cycle-format";
import { errorMessage } from "@/components/project/error-message";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useUpdateTaskCycle from "@/hooks/mutations/task/use-update-task-cycle";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type TaskCyclePopoverProps = {
  task: Task;
  children: React.ReactNode;
};

export default function TaskCyclePopover({
  task,
  children,
}: TaskCyclePopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useGetProjectCycles(task.projectId);
  const { mutateAsync: updateTaskCycle } = useUpdateTaskCycle();
  const { canUpdateTasks } = useWorkspacePermission();

  if (!canUpdateTasks()) return <>{children}</>;

  const cycles = data?.cycles ?? [];
  const { current, upcoming } = partitionAssignableCycles(cycles);
  const cycleFallback = (num: number) =>
    t("tasks:cycles.numberedTitle", { number: num });

  const assignedCycle = task.cycleId
    ? cycles.find((cycle) => cycle.id === task.cycleId)
    : undefined;
  const assignedIsOpen =
    assignedCycle &&
    (assignedCycle.id === current?.id ||
      upcoming.some((cycle) => cycle.id === assignedCycle.id));

  const options: OptionMenuItem[] = [
    {
      value: "__none__",
      label: t("tasks:cycles.noCycle"),
      selected: !task.cycleId,
      pinned: true,
    },
    ...(assignedCycle && !assignedIsOpen
      ? [
          {
            value: assignedCycle.id,
            label: formatCycleTitle(assignedCycle, cycleFallback),
            hint: formatCycleDateRange(
              assignedCycle.startsOn,
              assignedCycle.endsOn,
            ),
            icon: <IterationCw className="size-4" />,
            selected: true,
          },
        ]
      : []),
    ...(current
      ? [
          {
            value: current.id,
            label: `${t("tasks:cycles.current")} · ${formatCycleTitle(current, cycleFallback)}`,
            hint: formatCycleDateRange(current.startsOn, current.endsOn),
            icon: <IterationCw className="size-4" />,
            selected: task.cycleId === current.id,
          },
        ]
      : []),
    ...upcoming.map((cycle, index) => ({
      value: cycle.id,
      label:
        index === 0
          ? `${t("tasks:cycles.next")} · ${formatCycleTitle(cycle, cycleFallback)}`
          : formatCycleTitle(cycle, cycleFallback),
      hint: formatCycleDateRange(cycle.startsOn, cycle.endsOn),
      icon: <IterationCw className="size-4" />,
      selected: task.cycleId === cycle.id,
    })),
  ];

  const handleSelect = async (value: string) => {
    setOpen(false);
    const currentSelection = task.cycleId ?? "__none__";
    if (value === currentSelection) return;
    try {
      await updateTaskCycle({
        taskId: task.id,
        projectId: task.projectId,
        cycleId: value === "__none__" ? null : value,
      });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.taskUpdateError")));
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <OptionMenu
          label={t("tasks:cycles.label")}
          placeholder={t("tasks:cycles.searchPlaceholder")}
          options={options}
          onSelect={(value) => void handleSelect(value)}
          status={
            isLoading ? (
              t("common:empty.loading")
            ) : isError ? (
              <span className="text-destructive-foreground">
                {t("common:error.title")}
              </span>
            ) : undefined
          }
        />
      </PopoverContent>
    </Popover>
  );
}
