import { ExternalLinkIcon, ListMinusIcon, XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RowActionsMenu } from "@/components/settings/row-actions-menu";
import { EstimateChip } from "@/components/task-chips/estimate-chip";
import useUpdateTaskCycle from "@/hooks/mutations/task/use-update-task-cycle";
import useUpdateTaskMilestone from "@/hooks/mutations/task/use-update-task-milestone";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import { useUpdateTaskStatus } from "@/hooks/mutations/task/use-update-task-status";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getStatusLabel } from "@/lib/i18n/domain";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type MilestoneTaskRowProps = {
  task: Task;
  projectId: string;
  onOpenTask: (taskId: string) => void;
};

export function MilestoneTaskRow({
  task,
  projectId,
  onOpenTask,
}: MilestoneTaskRowProps) {
  const { t } = useTranslation();
  const { canUpdateTasks } = useWorkspacePermission();
  const projectSlug = useCachedProject((project) => project.slug);
  const { mutateAsync: updateStatus } = useUpdateTaskStatus();
  const { mutateAsync: updateMilestone } = useUpdateTaskMilestone();
  const { mutateAsync: updateCycle } = useUpdateTaskCycle();
  const isPlanned = task.status === "planned";
  const hasMilestone = Boolean(task.milestoneId);
  const hasCycle = Boolean(task.cycleId);

  const moveToBacklog = async () => {
    try {
      await updateStatus({ ...task, status: "planned" });
      toast.success(t("tasks:milestones.movedToBacklog"));
    } catch {
      toast.error(t("tasks:milestones.taskUpdateError"));
    }
  };

  const removeFromMilestone = async () => {
    try {
      await updateMilestone({
        taskId: task.id,
        projectId,
        milestoneId: null,
      });
    } catch {
      toast.error(t("tasks:milestones.taskUpdateError"));
    }
  };

  const removeFromCycle = async () => {
    try {
      await updateCycle({
        taskId: task.id,
        projectId,
        cycleId: null,
      });
    } catch {
      toast.error(t("tasks:cycles.taskUpdateError"));
    }
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 text-sm">
      <span className="w-14 shrink-0 truncate font-mono text-xs text-muted-foreground">
        {projectSlug ? `${projectSlug}-${task.number}` : `#${task.number}`}
      </span>
      <button
        type="button"
        onClick={() => onOpenTask(task.id)}
        className="min-w-0 flex-1 truncate text-left outline-none hover:text-primary focus-visible:underline"
      >
        {task.title}
      </button>
      <EstimateChip task={task} />
      <span className="shrink-0 text-xs text-muted-foreground">
        {getStatusLabel(task.status)}
      </span>
      {canUpdateTasks() ? (
        <RowActionsMenu
          label={t("tasks:milestones.actions")}
          actions={[
            {
              id: "open",
              label: t("tasks:milestones.openTask"),
              icon: ExternalLinkIcon,
              onSelect: () => onOpenTask(task.id),
            },
            ...(isPlanned
              ? []
              : [
                  {
                    id: "move-to-backlog",
                    label: t("tasks:milestones.moveToBacklog"),
                    icon: ListMinusIcon,
                    onSelect: () => void moveToBacklog(),
                  },
                ]),
            ...(hasMilestone
              ? [
                  {
                    id: "remove-from-milestone",
                    label: t("tasks:milestones.removeFromMilestone"),
                    icon: XIcon,
                    onSelect: () => void removeFromMilestone(),
                  },
                ]
              : []),
            ...(hasCycle
              ? [
                  {
                    id: "remove-from-cycle",
                    label: t("tasks:cycles.removeFromCycle"),
                    icon: XIcon,
                    onSelect: () => void removeFromCycle(),
                  },
                ]
              : []),
          ]}
        />
      ) : null}
    </div>
  );
}
