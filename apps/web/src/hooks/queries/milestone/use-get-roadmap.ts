import { useQuery } from "@tanstack/react-query";
import getRoadmap from "@/fetchers/milestone/get-roadmap";

function useGetRoadmap(workspaceId: string) {
  return useQuery({
    queryKey: ["roadmap", workspaceId],
    queryFn: () => getRoadmap({ workspaceId }),
    enabled: !!workspaceId,
  });
}

export default useGetRoadmap;
