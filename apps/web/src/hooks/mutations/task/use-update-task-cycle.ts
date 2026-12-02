import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskCycle from "@/fetchers/task/update-task-cycle";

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

export default useUpdateTaskCycle;
