import { useQuery } from "@tanstack/react-query";
import getCycleSettings from "@/fetchers/cycle/get-cycle-settings";

function useGetCycleSettings(projectId: string) {
  return useQuery({
    queryKey: ["cycle-settings", projectId],
    queryFn: () => getCycleSettings({ projectId }),
    enabled: Boolean(projectId),
  });
}

export default useGetCycleSettings;
