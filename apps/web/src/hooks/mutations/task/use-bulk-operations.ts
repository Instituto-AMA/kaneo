import { invalidateBulkTaskStatus } from "./invalidate-bulk-task-status";
import { useBulkArchiveTasks } from "./use-bulk-archive-tasks";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateMyWork } from "@/lib/invalidate-my-work";
import bulkOperation from "@/fetchers/task/bulk-operation";
import deleteTask from "@/fetchers/task/delete-task";
import { removeTasksFromRelations } from "./remove-task-from-relations";

export function useBulkOperations(projectId?: string) {
  const queryClientRef = useQueryClient();

  const invalidateCommon = () => {
    queryClientRef.invalidateQueries({ queryKey: ["tasks"] });
    queryClientRef.invalidateQueries({ queryKey: ["projects"] });
    invalidateMyWork(queryClientRef);
  };

  const bulkDelete = useMutation({
    mutationFn: async (taskIds: string[]) => {
      await Promise.all(taskIds.map((id) => deleteTask(id)));
    },
    onSuccess: (_, taskIds) => {
      removeTasksFromRelations(queryClientRef, taskIds);
      invalidateCommon();
      queryClientRef.invalidateQueries({
        queryKey: projectId ? ["milestones", projectId] : ["milestones"],
      });
      queryClientRef.invalidateQueries({ queryKey: ["roadmap"] });
      queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
    },
  });

  const bulkArchive = useBulkArchiveTasks();

  const bulkChangeStatus = useMutation({
    mutationFn: ({ taskIds, status }: { taskIds: string[]; status: string }) =>
      bulkOperation({ taskIds, operation: "updateStatus", value: status }),
    onSuccess: (_, { taskIds }) => {
      invalidateBulkTaskStatus(queryClientRef, taskIds);
    },
  });

  const bulkAssign = useMutation({
    mutationFn: async ({
      taskIds,
      userId,
    }: {
      taskIds: string[];
      userId: string;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateAssignee",
        value: userId,
      });
    },
    onSuccess: invalidateCommon,
  });

  const bulkMoveToBacklog = useMutation({
    mutationFn: async (taskIds: string[]) => {
      await bulkOperation({
        taskIds,
        operation: "updateStatus",
        value: "planned",
      });
    },
    onSuccess: (_, taskIds) => {
      invalidateBulkTaskStatus(queryClientRef, taskIds);
    },
  });

  const bulkMoveToBoard = useMutation({
    mutationFn: async ({
      taskIds,
      status,
    }: {
      taskIds: string[];
      status: string;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateStatus",
        value: status,
      });
    },
    onSuccess: (_, { taskIds }) => {
      invalidateBulkTaskStatus(queryClientRef, taskIds);
    },
  });

  const bulkPriority = useMutation({
    mutationFn: async ({
      taskIds,
      priority,
    }: {
      taskIds: string[];
      priority: string;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updatePriority",
        value: priority,
      });
    },
    onSuccess: invalidateCommon,
  });

  const bulkSetMilestone = useMutation({
    mutationFn: async ({
      taskIds,
      milestoneId,
    }: {
      taskIds: string[];
      milestoneId: string | null;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateMilestone",
        value: milestoneId,
      });
    },
    onSuccess: () => {
      invalidateCommon();
      queryClientRef.invalidateQueries({
        queryKey: projectId ? ["milestones", projectId] : ["milestones"],
      });
      queryClientRef.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });

  const bulkSetCycle = useMutation({
    mutationFn: async ({
      taskIds,
      cycleId,
    }: {
      taskIds: string[];
      cycleId: string | null;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateCycle",
        value: cycleId,
      });
    },
    onSuccess: () => {
      invalidateCommon();
      queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
      queryClientRef.invalidateQueries({ queryKey: ["workspace-insights"] });
    },
  });

  const bulkSetEstimate = useMutation({
    mutationFn: async ({
      taskIds,
      estimate,
    }: {
      taskIds: string[];
      estimate: number | null;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateEstimate",
        value: estimate === null ? null : String(estimate),
      });
    },
    onSuccess: () => {
      invalidateCommon();
      queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
      queryClientRef.invalidateQueries({ queryKey: ["workspace-insights"] });
    },
  });

  const bulkAddLabel = useMutation({
    mutationFn: async ({
      taskIds,
      labelId,
    }: {
      taskIds: string[];
      labelId: string;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "addLabel",
        value: labelId,
      });
    },
    onSuccess: () => {
      invalidateCommon();
      queryClientRef.invalidateQueries({ queryKey: ["labels"] });
    },
  });

  const bulkRemoveLabel = useMutation({
    mutationFn: async ({
      taskIds,
      labelId,
    }: {
      taskIds: string[];
      labelId: string;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "removeLabel",
        value: labelId,
      });
    },
    onSuccess: () => {
      invalidateCommon();
      queryClientRef.invalidateQueries({ queryKey: ["labels"] });
    },
  });

  const bulkDueDate = useMutation({
    mutationFn: async ({
      taskIds,
      dueDate,
    }: {
      taskIds: string[];
      dueDate: string | null;
    }) => {
      await bulkOperation({
        taskIds,
        operation: "updateDueDate",
        value: dueDate,
      });
    },
    onSuccess: invalidateCommon,
  });

  return {
    bulkDelete: bulkDelete.mutateAsync,
    isDeleting: bulkDelete.isPending,
    bulkArchive: bulkArchive.mutateAsync,
    bulkChangeStatus: bulkChangeStatus.mutateAsync,
    isChangingStatus: bulkChangeStatus.isPending,
    bulkAssign: bulkAssign.mutateAsync,
    bulkMoveToBacklog: bulkMoveToBacklog.mutateAsync,
    bulkMoveToBoard: bulkMoveToBoard.mutateAsync,
    bulkPriority: bulkPriority.mutateAsync,
    bulkSetMilestone: bulkSetMilestone.mutateAsync,
    bulkSetCycle: bulkSetCycle.mutateAsync,
    bulkSetEstimate: bulkSetEstimate.mutateAsync,
    bulkAddLabel: bulkAddLabel.mutateAsync,
    bulkRemoveLabel: bulkRemoveLabel.mutateAsync,
    bulkDueDate: bulkDueDate.mutateAsync,
  };
}
