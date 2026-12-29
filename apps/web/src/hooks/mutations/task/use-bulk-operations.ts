import { useMutation, useQueryClient } from "@tanstack/react-query";
import bulkOperation from "@/fetchers/task/bulk-operation";
import { invalidateMyWork } from "@/lib/invalidate-my-work";
import { invalidateBulkTaskStatus } from "./invalidate-bulk-task-status";
import { removeTasksFromRelations } from "./remove-task-from-relations";
import { useBulkArchiveTasks } from "./use-bulk-archive-tasks";

export function useBulkOperations(projectId?: string) {
  const queryClientRef = useQueryClient();

  const invalidateCommon = (taskIds?: string[]) => {
    if (taskIds) {
      for (const taskId of taskIds) {
        void queryClientRef.invalidateQueries({ queryKey: ["task", taskId] });
        void queryClientRef.invalidateQueries({
          queryKey: ["activities", taskId],
        });
      }
    }
    void queryClientRef.invalidateQueries({ queryKey: ["tasks"] });
    void queryClientRef.invalidateQueries({ queryKey: ["projects"] });
    void queryClientRef.invalidateQueries({ queryKey: ["notifications"] });
    invalidateMyWork(queryClientRef);
  };

  const bulkDelete = useMutation({
    mutationFn: async (taskIds: string[]) =>
      bulkOperation({ taskIds, operation: "delete" }),
    onSuccess: (_, taskIds) => {
      for (const taskId of taskIds) {
        queryClientRef.removeQueries({ queryKey: ["task", taskId] });
        queryClientRef.removeQueries({ queryKey: ["activities", taskId] });
      }
      removeTasksFromRelations(queryClientRef, taskIds);
      invalidateCommon();
      void queryClientRef.invalidateQueries({
        queryKey: projectId ? ["milestones", projectId] : ["milestones"],
      });
      void queryClientRef.invalidateQueries({ queryKey: ["roadmap"] });
      void queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      void queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClientRef.invalidateQueries({
        queryKey: ["workspace-insights"],
      });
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
      userId: string | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateAssignee",
        value: userId,
      }),
    onSuccess: (_, { taskIds }) => invalidateCommon(taskIds),
  });

  const bulkMoveToBacklog = useMutation({
    mutationFn: async (taskIds: string[]) =>
      bulkOperation({
        taskIds,
        operation: "updateStatus",
        value: "planned",
      }),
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
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateStatus",
        value: status,
      }),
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
    }) =>
      bulkOperation({
        taskIds,
        operation: "updatePriority",
        value: priority,
      }),
    onSuccess: (_, { taskIds }) => invalidateCommon(taskIds),
  });

  const bulkSetMilestone = useMutation({
    mutationFn: async ({
      taskIds,
      milestoneId,
    }: {
      taskIds: string[];
      milestoneId: string | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateMilestone",
        value: milestoneId,
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({
        queryKey: projectId ? ["milestones", projectId] : ["milestones"],
      });
      void queryClientRef.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });

  const bulkSetCycle = useMutation({
    mutationFn: async ({
      taskIds,
      cycleId,
    }: {
      taskIds: string[];
      cycleId: string | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateCycle",
        value: cycleId,
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      void queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClientRef.invalidateQueries({
        queryKey: ["workspace-insights"],
      });
    },
  });

  const bulkSetEstimate = useMutation({
    mutationFn: async ({
      taskIds,
      estimate,
    }: {
      taskIds: string[];
      estimate: number | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateEstimate",
        value: estimate === null ? null : String(estimate),
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({
        queryKey: projectId ? ["cycles", projectId] : ["cycles"],
      });
      void queryClientRef.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClientRef.invalidateQueries({
        queryKey: ["workspace-insights"],
      });
    },
  });

  const bulkAddLabel = useMutation({
    mutationFn: async ({
      taskIds,
      labelId,
    }: {
      taskIds: string[];
      labelId: string;
    }) =>
      bulkOperation({
        taskIds,
        operation: "addLabel",
        value: labelId,
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({ queryKey: ["labels"] });
    },
  });

  const bulkRemoveLabel = useMutation({
    mutationFn: async ({
      taskIds,
      labelId,
    }: {
      taskIds: string[];
      labelId: string;
    }) =>
      bulkOperation({
        taskIds,
        operation: "removeLabel",
        value: labelId,
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({ queryKey: ["labels"] });
    },
  });

  const bulkDueDate = useMutation({
    mutationFn: async ({
      taskIds,
      dueDate,
    }: {
      taskIds: string[];
      dueDate: string | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "updateDueDate",
        value: dueDate,
      }),
    onSuccess: (_, { taskIds }) => invalidateCommon(taskIds),
  });

  const bulkSetParent = useMutation({
    mutationFn: async ({
      taskIds,
      parentId,
    }: {
      taskIds: string[];
      parentId: string | null;
    }) =>
      bulkOperation({
        taskIds,
        operation: "setParent",
        value: parentId,
      }),
    onSuccess: (_, { taskIds }) => {
      invalidateCommon(taskIds);
      void queryClientRef.invalidateQueries({ queryKey: ["task-relations"] });
    },
  });

  const isPending =
    bulkSetParent.isPending ||
    bulkDelete.isPending ||
    bulkArchive.isPending ||
    bulkChangeStatus.isPending ||
    bulkAssign.isPending ||
    bulkMoveToBacklog.isPending ||
    bulkMoveToBoard.isPending ||
    bulkPriority.isPending ||
    bulkSetMilestone.isPending ||
    bulkSetCycle.isPending ||
    bulkSetEstimate.isPending ||
    bulkAddLabel.isPending ||
    bulkRemoveLabel.isPending ||
    bulkDueDate.isPending;

  return {
    isPending,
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
    bulkSetParent: bulkSetParent.mutateAsync,
  };
}
