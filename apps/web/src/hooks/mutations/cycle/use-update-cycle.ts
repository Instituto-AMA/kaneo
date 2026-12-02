import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateCycle, {
  type UpdateCycleInput,
} from "@/fetchers/cycle/update-cycle";

function useUpdateCycle(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateCycleInput) => updateCycle(variables),
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["cycles", projectId] });
      void queryClient.invalidateQueries({
        queryKey: ["cycle-report", variables.id],
      });
      void queryClient.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      void queryClient.invalidateQueries({ queryKey: ["workspace-insights"] });
    },
  });
}

export default useUpdateCycle;
