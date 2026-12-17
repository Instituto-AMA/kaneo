import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useUpdateTaskEstimate from "@/hooks/mutations/task/use-update-task-estimate";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";
import {
  ESTIMATE_SHORTCUT_POINTS,
  EstimatePickerContent,
} from "./estimate-picker-content";

export { ESTIMATE_SHORTCUT_POINTS };

type TaskEstimatePopoverProps = {
  task: Task;
  children: React.ReactNode;
};

export default function TaskEstimatePopover({
  task,
  children,
}: TaskEstimatePopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { mutateAsync: updateTaskEstimate } = useUpdateTaskEstimate();
  const { canUpdateTasks } = useWorkspacePermission();

  if (!canUpdateTasks()) return <>{children}</>;

  const currentEstimate = task.estimate === undefined ? null : task.estimate;

  const applyEstimate = async (next: number | null) => {
    setOpen(false);
    if (next === currentEstimate) return;
    try {
      await updateTaskEstimate({
        taskId: task.id,
        projectId: task.projectId,
        estimate: next,
      });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:estimate.updateError")));
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <EstimatePickerContent
          value={currentEstimate}
          onSelect={(next) => void applyEstimate(next)}
        />
      </PopoverContent>
    </Popover>
  );
}
