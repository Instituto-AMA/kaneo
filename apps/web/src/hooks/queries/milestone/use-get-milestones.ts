import { useQuery } from "@tanstack/react-query";
import getMilestones from "@/fetchers/milestone/get-milestones";

function useGetMilestones(projectId: string) {
  return useQuery({
    queryKey: ["milestones", projectId],
    queryFn: () => getMilestones({ projectId }),
    enabled: !!projectId,
    // The app disables refetchOnMount globally; reopen stale milestones after edits elsewhere.
    refetchOnMount: true,
  });
}

export default useGetMilestones;
