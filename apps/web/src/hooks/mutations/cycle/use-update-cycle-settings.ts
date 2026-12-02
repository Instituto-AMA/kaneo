import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateCycleSettings, {
  type UpdateCycleSettingsInput,
} from "@/fetchers/cycle/update-cycle-settings";

function useUpdateCycleSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateCycleSettingsInput) =>
      updateCycleSettings(variables),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(
        ["cycle-settings", variables.projectId],
        updated,
      );
      void queryClient.invalidateQueries({
        queryKey: ["cycles", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["cycle-report"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace-insights"] });
    },
  });
}

export default useUpdateCycleSettings;
