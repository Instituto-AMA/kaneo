import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateMilestone from "@/fetchers/milestone/update-milestone";
import type { MilestoneCheckpointInput } from "@/types/milestone";

export type UpdateMilestoneVariables = {
  id: string;
  projectId: string;
  name?: string;
  description?: string | null;
  startDate?: string | null;
  targetDate?: string | null;
  checkpoints?: MilestoneCheckpointInput[];
  blockedBy?: string[];
};

function useUpdateMilestone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: UpdateMilestoneVariables) =>
      updateMilestone({
        id: variables.id,
        name: variables.name,
        description: variables.description,
        startDate: variables.startDate,
        targetDate: variables.targetDate,
        checkpoints: variables.checkpoints,
        blockedBy: variables.blockedBy,
      }),
    // Returning the refetch makes callers resolve once the list shows the
    // saved dates, so a dragged timeline bar does not flicker back.
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
      return queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
    },
  });
}

export default useUpdateMilestone;
