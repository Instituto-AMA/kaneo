import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskMilestone from "@/fetchers/task/update-task-milestone";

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
    onSuccess: (_updated, variables) => {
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
