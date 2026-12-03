import {
  ArchiveIcon,
  CalendarDaysIcon,
  CircleDotIcon,
  IterationCwIcon,
  MilestoneIcon,
  SquareKanbanIcon,
  SquircleDashedIcon,
  TagIcon,
  Trash2Icon,
  TriangleIcon,
  UserRoundIcon,
} from "lucide-react";
import { createElement, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBulkOperations } from "@/hooks/mutations/task/use-bulk-operations";
import useGetLabelsByWorkspace from "@/hooks/queries/label/use-get-labels-by-workspace";
import useActiveWorkspace from "@/hooks/queries/workspace/use-active-workspace";
import useGetProjectMembers from "@/hooks/queries/workspace-users/use-get-project-members";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { PriorityGlyph } from "@/components/task-chips/priority-glyph";
import { type ToastIcon, toast } from "@/lib/toast";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import { getBulkLabelSets } from "./bulk-label-sets";

export function useBulkActions(
  selectedTaskIds: Set<string>,
  clearSelection: () => void,
) {
  const { t } = useTranslation();
  const project = useCachedProject();
  const operations = useBulkOperations(project?.id);
  const { data: workspace } = useActiveWorkspace();
  const { data: members = [] } = useGetProjectMembers({
    workspaceId: workspace?.id ?? "",
    projectId: project?.id ?? "",
  });
  const { data: workspaceLabels = [] } = useGetLabelsByWorkspace(
    workspace?.id ?? "",
  );
  const { canUpdateTasks, canDeleteTasks, canAssignTasks, canUpdateLabels } =
    useWorkspacePermission();
  const [deleteCount, setDeleteCount] = useState<number | null>(null);
  const [lastDeleteCount, setLastDeleteCount] = useState(0);

  const { labels, removableLabels } = useMemo(() => {
    const projectTasks = project
      ? [
          ...project.columns.flatMap((column) => column.tasks),
          ...project.plannedTasks,
          ...project.archivedTasks,
        ]
      : [];
    return getBulkLabelSets(workspaceLabels, selectedTaskIds, projectTasks);
  }, [workspaceLabels, selectedTaskIds, project]);

  const count = selectedTaskIds.size;
  const taskIds = () => Array.from(selectedTaskIds);

  const run = async (
    action: () => Promise<unknown>,
    success: string,
    icon: ToastIcon,
    error: string,
  ) => {
    try {
      await action();
      toast.success(success, { icon });
      clearSelection();
    } catch (_error) {
      toast.error(error);
    }
  };

  return {
    count,
    projectId: project?.id ?? "",
    columns: project?.columns ?? [],
    members,
    labels,
    removableLabels,
    permissions: {
      edit: canUpdateTasks(),
      delete: canDeleteTasks(),
      assign: canAssignTasks(),
      labels: canUpdateLabels(),
    },
    changeStatus: (status: string) =>
      run(
        () => operations.bulkChangeStatus({ taskIds: taskIds(), status }),
        t("tasks:bulk.updateSuccess", { count }),
        CircleDotIcon,
        t("tasks:bulk.updateError"),
      ),
    setPriority: (priority: string) =>
      run(
        () => operations.bulkPriority({ taskIds: taskIds(), priority }),
        t("tasks:bulk.updateSuccess", { count }),
        ({ className }) =>
          createElement(PriorityGlyph, { priority, className }),
        t("tasks:bulk.updatePriorityError"),
      ),
    setMilestone: (milestoneId: string | null) =>
      run(
        () => operations.bulkSetMilestone({ taskIds: taskIds(), milestoneId }),
        t("tasks:milestones.bulkSetSuccess", { count }),
        MilestoneIcon,
        t("tasks:bulk.updateError"),
      ),
    setCycle: (cycleId: string | null) =>
      run(
        () => operations.bulkSetCycle({ taskIds: taskIds(), cycleId }),
        t("tasks:cycles.bulkSetSuccess", { count }),
        IterationCwIcon,
        t("tasks:bulk.updateError"),
      ),
    setEstimate: (estimate: number | null) =>
      run(
        () => operations.bulkSetEstimate({ taskIds: taskIds(), estimate }),
        t("tasks:estimate.bulkSetSuccess", { count }),
        TriangleIcon,
        t("tasks:bulk.updateError"),
      ),
    assign: (userId: string) =>
      run(
        () => operations.bulkAssign({ taskIds: taskIds(), userId }),
        t("tasks:bulk.assignSuccess", { count }),
        UserRoundIcon,
        t("tasks:bulk.assignError"),
      ),
    addLabel: (labelId: string) =>
      run(
        () => operations.bulkAddLabel({ taskIds: taskIds(), labelId }),
        t("tasks:bulk.addLabelSuccess", { count }),
        TagIcon,
        t("tasks:bulk.addLabelError"),
      ),
    removeLabel: (labelId: string) =>
      run(
        () => operations.bulkRemoveLabel({ taskIds: taskIds(), labelId }),
        t("tasks:bulk.removeLabelSuccess", { count }),
        TagIcon,
        t("tasks:bulk.removeLabelError"),
      ),
    setDueDate: (date: Date | undefined) =>
      run(
        () =>
          operations.bulkDueDate({
            taskIds: taskIds(),
            dueDate: date?.toISOString() ?? null,
          }),
        t("tasks:bulk.updateSuccess", { count }),
        CalendarDaysIcon,
        t("tasks:bulk.updateDueDateError"),
      ),
    moveToBacklog: () =>
      run(
        () => operations.bulkMoveToBacklog(taskIds()),
        t("tasks:bulk.moveToBacklogSuccess", { count }),
        SquircleDashedIcon,
        t("tasks:bulk.moveToBacklogError"),
      ),
    moveToBoard: (status: string) =>
      run(
        () => operations.bulkMoveToBoard({ taskIds: taskIds(), status }),
        t("tasks:bulk.moveToBoardSuccess", { count }),
        SquareKanbanIcon,
        t("tasks:bulk.moveToBoardError"),
      ),
    archive: () =>
      run(
        () => operations.bulkArchive(taskIds()),
        t("tasks:bulk.archiveSuccess", { count }),
        ArchiveIcon,
        t("tasks:bulk.archiveError"),
      ),
    deleteConfirm: {
      open: deleteCount !== null,
      count: deleteCount ?? lastDeleteCount,
      pending: operations.isDeleting,
      request: () => {
        setDeleteCount(count);
        setLastDeleteCount(count);
      },
      onOpenChange: (open: boolean) => {
        if (!open) setDeleteCount(null);
      },
      confirm: async () => {
        const deleted = deleteCount ?? count;
        try {
          await operations.bulkDelete(taskIds());
          toast.success(t("tasks:bulk.deleteSuccess", { count: deleted }), {
            icon: Trash2Icon,
          });
          setDeleteCount(null);
          clearSelection();
        } catch (_error) {
          toast.error(t("tasks:bulk.deleteError"));
        }
      },
    },
  };
}

export type BulkActions = ReturnType<typeof useBulkActions>;
