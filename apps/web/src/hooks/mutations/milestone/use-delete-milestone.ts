import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteMilestone from "@/fetchers/milestone/delete-milestone";

export type DeleteMilestoneVariables = {
  id: string;
  projectId: string;
};

function useDeleteMilestone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: DeleteMilestoneVariables) => deleteMilestone({ id }),
    onSuccess: (_deleted, variables: DeleteMilestoneVariables) => {
      void queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
      void queryClient.invalidateQueries({
        queryKey: ["tasks", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["task"] });
    },
  });
}

export default useDeleteMilestone;
