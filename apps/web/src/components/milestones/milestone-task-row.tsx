import { ExternalLinkIcon, ListMinusIcon, XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { RowActionsMenu } from "@/components/settings/row-actions-menu";
import TaskStatusPopover from "@/components/task/task-status-popover";
import { EstimateChip } from "@/components/task-chips/estimate-chip";
import useUpdateTaskCycle from "@/hooks/mutations/task/use-update-task-cycle";
import useUpdateTaskMilestone from "@/hooks/mutations/task/use-update-task-milestone";
import { useUpdateTaskStatus } from "@/hooks/mutations/task/use-update-task-status";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getColumnIcon } from "@/lib/column";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";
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
  const canEdit = canUpdateTasks();
  const projectSlug = useCachedProject((project) => project.slug, projectId);
  const statusColumn = useCachedProject(
    (project) =>
      project.columns.find(
        (col) => col.slug === task.status || col.id === task.status,
      ),
    projectId,
  );
  const { mutateAsync: updateStatus } = useUpdateTaskStatus();
  const { mutateAsync: updateMilestone } = useUpdateTaskMilestone();
  const { mutateAsync: updateCycle } = useUpdateTaskCycle();
  const isPlanned = task.status === "planned";
  const hasMilestone = Boolean(task.milestoneId);
  const hasCycle = Boolean(task.cycleId);
  const statusLabel = getStatusDisplayLabel(task.status, statusColumn?.name);
  const statusIcon = getColumnIcon(
    task.status,
    statusColumn?.isFinal,
    statusColumn?.icon,
  );

  const moveToBacklog = async () => {
    try {
      await updateStatus({ ...task, status: "planned" });
      toast.success(t("tasks:milestones.movedToBacklog"));
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:popover.status.updateError")));
    }
  };

  const removeFromMilestone = async () => {
    try {
      await updateMilestone({
        taskId: task.id,
        projectId,
        milestoneId: null,
      });
      toast.success(t("tasks:milestones.removedFromMilestone"));
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.taskUpdateError")));
    }
  };

  const removeFromCycle = async () => {
    try {
      await updateCycle({
        taskId: task.id,
        projectId,
        cycleId: null,
      });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.taskUpdateError")));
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
      {canEdit ? (
        <TaskStatusPopover task={task}>
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5 [&_svg]:shrink-0"
          >
            {statusIcon}
            <span>{statusLabel}</span>
          </button>
        </TaskStatusPopover>
      ) : (
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
          {statusIcon}
          <span>{statusLabel}</span>
        </span>
      )}
      {canEdit ? (
        <RowActionsMenu
          label={t("tasks:bulk.moreActions")}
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
