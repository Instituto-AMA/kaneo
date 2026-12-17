import { useTranslation } from "react-i18next";
import { formatCycleTitle } from "@/components/cycles/cycle-format";
import { useGetColumns } from "@/hooks/queries/column/use-get-columns";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import useGetLabelsByTask from "@/hooks/queries/label/use-get-labels-by-task";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import useGetProject from "@/hooks/queries/project/use-get-project";
import useGetProjects from "@/hooks/queries/project/use-get-projects";
import useGetTask from "@/hooks/queries/task/use-get-task";
import { useGetActiveWorkspaceUsers } from "@/hooks/queries/workspace-users/use-get-active-workspace-users";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getDueDateStatus, isTaskCompleted } from "@/lib/due-date-status";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";

export function useTaskProperties(
  taskId: string,
  projectId: string,
  workspaceId: string,
) {
  const { t } = useTranslation();
  const { data: task } = useGetTask(taskId);
  const { data: project } = useGetProject({ id: projectId, workspaceId });
  const { data: columns = [] } = useGetColumns(projectId);
  const { data: workspaceUsers } = useGetActiveWorkspaceUsers(workspaceId);
  const { data: labels = [] } = useGetLabelsByTask(taskId);
  const { data: workspaceProjects = [] } = useGetProjects({ workspaceId });
  const { data: milestones = [] } = useGetMilestones(projectId);
  const { data: cycleData } = useGetProjectCycles(projectId);
  const { canUpdateTasks } = useWorkspacePermission();

  const statusColumn = columns.find(
    (column) => column.slug === task?.status || column.id === task?.status,
  );
  const milestone = task?.milestoneId
    ? milestones.find((item) => item.id === task.milestoneId)
    : undefined;
  const cycle = task?.cycleId
    ? cycleData?.cycles.find((item) => item.id === task.cycleId)
    : undefined;
  const cycleName = cycle
    ? formatCycleTitle(cycle, (number) =>
        t("tasks:cycles.numberedTitle", { number }),
      )
    : undefined;
  const cyclesEnabled = Boolean(cycleData?.settings.enabled);
  const hasEstimate = task?.estimate !== null && task?.estimate !== undefined;

  return {
    task,
    project,
    labels,
    milestone,
    cycle,
    cycleName,
    cyclesEnabled,
    hasEstimate,
    status: {
      label: getStatusDisplayLabel(task?.status ?? "", statusColumn?.name),
      isFinal: statusColumn?.isFinal ?? false,
      icon: statusColumn?.icon,
    },
    assignee: workspaceUsers?.members?.find(
      (member) => member.userId === task?.userId,
    ),
    dueStatus: getDueDateStatus(
      task?.dueDate ?? null,
      isTaskCompleted(task?.status ?? "", columns),
    ),
    canMoveTask:
      Boolean(task) &&
      canUpdateTasks() &&
      workspaceProjects.some((project) => project.id !== task?.projectId),
  };
}
