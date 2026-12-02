import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskEstimate from "@/fetchers/task/update-task-estimate";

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
    onSuccess: (_updated, variables) => {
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
