import { keepPreviousData, useQuery } from "@tanstack/react-query";
import getWorkspaceInsights, {
  type WorkspaceInsightsParams,
} from "@/fetchers/cycle/get-workspace-insights";

function useGetWorkspaceInsights(params: WorkspaceInsightsParams) {
  return useQuery({
    queryKey: [
      "workspace-insights",
      params.workspaceId,
      params.from ?? "",
      params.to ?? "",
      params.lastCycles ?? 0,
      params.projectIds?.slice().sort().join(",") ?? "",
    ],
    queryFn: () => getWorkspaceInsights(params),
    enabled: Boolean(params.workspaceId),
    placeholderData: keepPreviousData,
  });
}

export default useGetWorkspaceInsights;
