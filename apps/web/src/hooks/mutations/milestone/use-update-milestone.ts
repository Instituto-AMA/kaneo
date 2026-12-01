import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateMilestone from "@/fetchers/milestone/update-milestone";

export type UpdateMilestoneVariables = {
  id: string;
  projectId: string;
  name?: string;
  description?: string | null;
  startDate?: string | null;
  targetDate?: string | null;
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
      }),
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });
}

export default useUpdateMilestone;
