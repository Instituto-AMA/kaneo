import { useQuery } from "@tanstack/react-query";
import getProjectCycles from "@/fetchers/cycle/get-project-cycles";

function useGetProjectCycles(projectId: string, enabled = true) {
  return useQuery({
    queryKey: ["cycles", projectId],
    queryFn: () => getProjectCycles({ projectId }),
    enabled: Boolean(projectId) && enabled,
    refetchOnMount: true,
  });
}

export default useGetProjectCycles;
