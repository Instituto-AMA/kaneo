import { Triangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import TaskEstimatePopover from "@/components/task/task-estimate-popover";
import { cn } from "@/lib/cn";
import type Task from "@/types/task";
import { stopCardEvents } from "./stop-card-events";
import { taskChipClass } from "./task-chip-class";

type EstimateChipProps = {
  task: Task;
  className?: string;
};

export function EstimateChip({ task, className }: EstimateChipProps) {
  const { t } = useTranslation();
  if (task.estimate === null || task.estimate === undefined) {
    return null;
  }

  return (
    <TaskEstimatePopover task={task}>
      <button
        type="button"
        title={t("tasks:estimate.pointsCount", { count: task.estimate })}
        className={cn(taskChipClass, "tabular-nums", className)}
        {...stopCardEvents}
      >
        <Triangle className="text-chip-icon" />
        <span>{task.estimate}</span>
      </button>
    </TaskEstimatePopover>
  );
}
