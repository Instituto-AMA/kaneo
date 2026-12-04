import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskCycle from "@/fetchers/task/update-task-cycle";
import {
  getBoardCacheVersion,
  markBoardCacheChanged,
} from "@/lib/board-cache-version";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";

export type UpdateTaskCycleVariables = {
  taskId: string;
  projectId: string;
  cycleId: string | null;
};

function useUpdateTaskCycle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateTaskCycleVariables) =>
      updateTaskCycle({
        taskId: variables.taskId,
        cycleId: variables.cycleId,
      }),
    onMutate: (variables: UpdateTaskCycleVariables) => {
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
          cycleId: updated.cycleId ?? null,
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

export default useUpdateTaskCycle;
