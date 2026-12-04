import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskEstimate from "@/fetchers/task/update-task-estimate";
import {
  getBoardCacheVersion,
  markBoardCacheChanged,
} from "@/lib/board-cache-version";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";

export type UpdateTaskEstimateVariables = {
  taskId: string;
  projectId: string;
  estimate: number | null;
};

function useUpdateTaskEstimate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateTaskEstimateVariables) =>
      updateTaskEstimate({
        taskId: variables.taskId,
        estimate: variables.estimate,
      }),
    onMutate: (variables: UpdateTaskEstimateVariables) => {
      markBoardCacheChanged(queryClient, variables.projectId, variables.taskId);
      return {
        version: getBoardCacheVersion(
          queryClient,
          variables.projectId,
          variables.taskId,
        ),
      };
    },
    onSuccess: (updated, variables, context) => {
      updateBoardTaskCache(
        queryClient,
        variables.projectId,
        variables.taskId,
        {
          estimate: updated.estimate ?? null,
        },
        context?.version,
      );
      void queryClient.invalidateQueries({
        queryKey: ["task", variables.taskId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["tasks", variables.projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["cycles", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace-insights"] });
    },
  });
}

export default useUpdateTaskEstimate;
