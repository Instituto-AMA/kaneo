import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskMilestone from "@/fetchers/task/update-task-milestone";
import {
  getBoardCacheVersion,
  markBoardCacheChanged,
} from "@/lib/board-cache-version";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";

export type UpdateTaskMilestoneVariables = {
  taskId: string;
  projectId: string;
  milestoneId: string | null;
};

function useUpdateTaskMilestone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateTaskMilestoneVariables) =>
      updateTaskMilestone({
        taskId: variables.taskId,
        milestoneId: variables.milestoneId,
      }),
    onMutate: (variables: UpdateTaskMilestoneVariables) => {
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
          milestoneId: updated.milestoneId ?? null,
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
        queryKey: ["milestones", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });
}

export default useUpdateTaskMilestone;
