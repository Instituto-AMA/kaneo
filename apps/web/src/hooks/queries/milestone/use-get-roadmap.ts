import { useQuery } from "@tanstack/react-query";
import getRoadmap from "@/fetchers/milestone/get-roadmap";

function useGetRoadmap(workspaceId: string) {
  return useQuery({
    queryKey: ["roadmap", workspaceId],
    queryFn: () => getRoadmap({ workspaceId }),
    enabled: !!workspaceId,
    refetchOnMount: true,
    // The roadmap spans every project, and realtime events are per project,
    // so it refreshes on a timer while the page is visible instead.
    refetchInterval: 30_000,
  });
}

export default useGetRoadmap;
