import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useUpdateTaskCycle from "@/hooks/mutations/task/use-update-task-cycle";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type CycleBacklogPickerProps = {
  cycleId: string;
  projectId: string;
  projectSlug?: string;
  candidateTasks: Task[];
};

export function CycleBacklogPicker({
  cycleId,
  projectId,
  projectSlug,
  candidateTasks,
}: CycleBacklogPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { mutateAsync: updateTaskCycle } = useUpdateTaskCycle();

  const options: OptionMenuItem[] = candidateTasks.map((task) => {
    const code = task.number
      ? projectSlug
        ? `${projectSlug}-${task.number}`
        : `#${task.number}`
      : "";
    return {
      value: task.id,
      label: code ? `${code} · ${task.title}` : task.title,
      hint:
        task.estimate != null
          ? t("tasks:estimate.pointsShort", { count: task.estimate })
          : undefined,
    };
  });

  const handleSelect = async (taskId: string) => {
    setOpen(false);
    try {
      await updateTaskCycle({
        taskId,
        projectId,
        cycleId,
      });
      toast.success(t("tasks:cycles.taskAdded"));
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.taskUpdateError")));
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="xs">
          <Plus />
          {t("tasks:cycles.addTasks")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <OptionMenu
          label={t("tasks:cycles.addTasks")}
          placeholder={t("tasks:cycles.searchBacklogPlaceholder")}
          options={options}
          onSelect={(value) => void handleSelect(value)}
        />
      </PopoverContent>
    </Popover>
  );
}
