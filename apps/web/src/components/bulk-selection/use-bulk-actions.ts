import {
  ArchiveIcon,
  CalendarDaysIcon,
  CircleDotIcon,
  IterationCwIcon,
  ListTreeIcon,
  MilestoneIcon,
  SquareKanbanIcon,
  SquircleDashedIcon,
  TagIcon,
  Trash2Icon,
  TriangleIcon,
  UserRoundIcon,
} from "lucide-react";
import { createElement, useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { PriorityGlyph } from "@/components/task-chips/priority-glyph";
import { useBulkOperations } from "@/hooks/mutations/task/use-bulk-operations";
import useCreateTask from "@/hooks/mutations/task/use-create-task";
import useGetLabelsByWorkspace from "@/hooks/queries/label/use-get-labels-by-workspace";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import useActiveWorkspace from "@/hooks/queries/workspace/use-active-workspace";
import useGetProjectMembers from "@/hooks/queries/workspace-users/use-get-project-members";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { type ToastIcon, toast } from "@/lib/toast";
import { getBulkLabelSets } from "./bulk-label-sets";
import { useBulkRequestStore } from "./bulk-request-store";

export function useBulkActions(
  selectedTaskIds: Set<string>,
  clearSelection: () => void,
) {
  const { t } = useTranslation();
  const project = useCachedProject();
  const operations = useBulkOperations(project?.id);
  const { mutateAsync: createTask, isPending: isCreatingParent } =
    useCreateTask();
  const { data: workspace } = useActiveWorkspace();
  const { data: members = [] } = useGetProjectMembers({
    workspaceId: workspace?.id ?? "",
    projectId: project?.id ?? "",
  });
  const { data: workspaceLabels = [] } = useGetLabelsByWorkspace(
    workspace?.id ?? "",
  );
  const {
    canUpdateTasks,
    canDeleteTasks,
    canAssignTasks,
    canUpdateLabels,
    canCreateTasks,
  } = useWorkspacePermission();
  const [deleteCount, setDeleteCount] = useState<number | null>(null);
  const [lastDeleteCount, setLastDeleteCount] = useState(0);
  const pendingRef = useRef(false);
  // Stable so effects that close the dialog do not rerun on every render.
  const onDeleteConfirmOpenChange = useCallback((open: boolean) => {
    if (!open) setDeleteCount(null);
  }, []);

  const { labels, removableLabels, hasArchivedSelected, allArchivedSelected } =
    useMemo(() => {
      const projectTasks = project
        ? [
            ...project.columns.flatMap((column) => column.tasks),
            ...project.plannedTasks,
            ...project.archivedTasks,
          ]
        : [];
      const archivedIds = new Set(
        (project?.archivedTasks ?? []).map((task) => task.id),
      );
      let archivedCount = 0;
      for (const id of selectedTaskIds) {
        if (archivedIds.has(id)) archivedCount += 1;
      }
      const sets = getBulkLabelSets(
        workspaceLabels,
        selectedTaskIds,
        projectTasks,
      );
      return {
        ...sets,
        hasArchivedSelected: archivedCount > 0,
        allArchivedSelected:
          selectedTaskIds.size > 0 && archivedCount === selectedTaskIds.size,
      };
    }, [workspaceLabels, selectedTaskIds, project]);

  // Every other task of the project can adopt the selection. The server
  // refuses the ones that would close a loop.
  const parentCandidates = useMemo(
    () =>
      project
        ? [
            ...project.columns.flatMap((column) => column.tasks),
            ...project.plannedTasks,
          ]
            .filter((task) => !selectedTaskIds.has(task.id))
            .map((task) => ({
              id: task.id,
              label:
                task.number == null
                  ? task.title
                  : `${project.slug}-${task.number} ${task.title}`,
            }))
        : [],
    [project, selectedTaskIds],
  );

  const count = selectedTaskIds.size;

  const run = async (
    action: (ids: string[]) => Promise<unknown>,
    success: (affectedCount: number) => string,
    icon: ToastIcon,
    fallbackError: string,
    options?: { clearAfter?: boolean },
  ) => {
    const ids = Array.from(selectedTaskIds);
    if (ids.length === 0 || pendingRef.current) return;

    const { temporaryTaskId, release } = useBulkRequestStore.getState();
    const isTemporarySingle =
      Boolean(temporaryTaskId) &&
      ids.length === 1 &&
      ids[0] === temporaryTaskId;

    pendingRef.current = true;
    try {
      await action(ids);
      toast.success(success(ids.length), { icon });
      if (isTemporarySingle) {
        release();
        clearSelection();
      } else if (options?.clearAfter) {
        clearSelection();
      }
    } catch (error) {
      toast.error(errorMessage(error, fallbackError));
    } finally {
      pendingRef.current = false;
    }
  };

  return {
    count,
    isPending: operations.isPending || isCreatingParent,
    projectId: project?.id ?? "",
    parentCandidates,
    columns: project?.columns ?? [],
    members,
    labels,
    removableLabels,
    hasArchivedSelected,
    allArchivedSelected,
    permissions: {
      edit: canUpdateTasks(),
      create: canCreateTasks(),
      delete: canDeleteTasks(),
      assign: canAssignTasks(),
      labels: canUpdateLabels(),
    },
    changeStatus: (status: string) =>
      run(
        (taskIds) => operations.bulkChangeStatus({ taskIds, status }),
        (n) => t("tasks:bulk.updateSuccess", { count: n }),
        CircleDotIcon,
        t("tasks:bulk.updateError"),
      ),
    setPriority: (priority: string) =>
      run(
        (taskIds) => operations.bulkPriority({ taskIds, priority }),
        (n) => t("tasks:bulk.updateSuccess", { count: n }),
        ({ className }) =>
          createElement(PriorityGlyph, { priority, className }),
        t("tasks:bulk.updatePriorityError"),
      ),
    setMilestone: (milestoneId: string | null) =>
      run(
        (taskIds) => operations.bulkSetMilestone({ taskIds, milestoneId }),
        (n) => t("tasks:milestones.bulkSetSuccess", { count: n }),
        MilestoneIcon,
        t("tasks:bulk.updateError"),
      ),
    setCycle: (cycleId: string | null) =>
      run(
        (taskIds) => operations.bulkSetCycle({ taskIds, cycleId }),
        (n) => t("tasks:cycles.bulkSetSuccess", { count: n }),
        IterationCwIcon,
        t("tasks:bulk.updateError"),
      ),
    setEstimate: (estimate: number | null) =>
      run(
        (taskIds) => operations.bulkSetEstimate({ taskIds, estimate }),
        (n) => t("tasks:estimate.bulkSetSuccess", { count: n }),
        TriangleIcon,
        t("tasks:bulk.updateError"),
      ),
    assign: (userId: string | null) =>
      run(
        (taskIds) => operations.bulkAssign({ taskIds, userId }),
        (n) => t("tasks:bulk.assignSuccess", { count: n }),
        UserRoundIcon,
        t("tasks:bulk.assignError"),
      ),
    addLabel: (labelId: string) =>
      run(
        (taskIds) => operations.bulkAddLabel({ taskIds, labelId }),
        (n) => t("tasks:bulk.addLabelSuccess", { count: n }),
        TagIcon,
        t("tasks:bulk.addLabelError"),
      ),
    removeLabel: (labelId: string) =>
      run(
        (taskIds) => operations.bulkRemoveLabel({ taskIds, labelId }),
        (n) => t("tasks:bulk.removeLabelSuccess", { count: n }),
        TagIcon,
        t("tasks:bulk.removeLabelError"),
      ),
    setDueDate: (date: Date | undefined) =>
      run(
        (taskIds) =>
          operations.bulkDueDate({
            taskIds,
            dueDate: date?.toISOString() ?? null,
          }),
        (n) => t("tasks:bulk.updateSuccess", { count: n }),
        CalendarDaysIcon,
        t("tasks:bulk.updateDueDateError"),
      ),
    moveToBacklog: () =>
      run(
        (taskIds) => operations.bulkMoveToBacklog(taskIds),
        (n) => t("tasks:bulk.moveToBacklogSuccess", { count: n }),
        SquircleDashedIcon,
        t("tasks:bulk.moveToBacklogError"),
        { clearAfter: true },
      ),
    moveToPlanned: () =>
      run(
        (taskIds) => operations.bulkMoveToBacklog(taskIds),
        (n) => t("tasks:bulk.moveToPlannedSuccess", { count: n }),
        SquircleDashedIcon,
        t("tasks:bulk.moveToBacklogError"),
        { clearAfter: true },
      ),
    moveToBoard: (status: string) =>
      run(
        (taskIds) => operations.bulkMoveToBoard({ taskIds, status }),
        (n) => t("tasks:bulk.moveToBoardSuccess", { count: n }),
        SquareKanbanIcon,
        t("tasks:bulk.moveToBoardError"),
        { clearAfter: true },
      ),
    setParent: (parentId: string | null) =>
      run(
        (taskIds) => operations.bulkSetParent({ taskIds, parentId }),
        (n) =>
          parentId
            ? t("tasks:bulk.setParentSuccess", { count: n })
            : t("tasks:bulk.removeParentSuccess", { count: n }),
        ListTreeIcon,
        t("tasks:bulk.setParentError"),
        { clearAfter: true },
      ),
    createParent: (title: string) =>
      run(
        async (taskIds) => {
          const status = project?.columns[0]?.id;
          if (!project || !status) throw new Error("No column to create in");
          const parent = await createTask({
            title,
            description: "",
            projectId: project.id,
            status,
            priority: "no-priority",
          });
          await operations.bulkSetParent({ taskIds, parentId: parent.id });
        },
        (n) => t("tasks:bulk.setParentSuccess", { count: n }),
        ListTreeIcon,
        t("tasks:bulk.setParentError"),
        { clearAfter: true },
      ),
    archive: () =>
      run(
        (taskIds) => operations.bulkArchive(taskIds),
        (n) => t("tasks:bulk.archiveSuccess", { count: n }),
        ArchiveIcon,
        t("tasks:bulk.archiveError"),
        { clearAfter: true },
      ),
    deleteConfirm: {
      open: deleteCount !== null,
      count: deleteCount ?? lastDeleteCount,
      pending: operations.isDeleting,
      request: () => {
        if (count === 0) return;
        setDeleteCount(count);
        setLastDeleteCount(count);
      },
      onOpenChange: onDeleteConfirmOpenChange,
      confirm: async () => {
        const ids = Array.from(selectedTaskIds);
        if (ids.length === 0 || pendingRef.current) return;
        const deleted = deleteCount ?? ids.length;
        pendingRef.current = true;
        try {
          await operations.bulkDelete(ids);
          toast.success(t("tasks:bulk.deleteSuccess", { count: deleted }), {
            icon: Trash2Icon,
          });
          setDeleteCount(null);
          useBulkRequestStore.getState().release();
          clearSelection();
        } catch (error) {
          toast.error(errorMessage(error, t("tasks:bulk.deleteError")));
        } finally {
          pendingRef.current = false;
        }
      },
    },
  };
}

export type BulkActions = ReturnType<typeof useBulkActions>;
