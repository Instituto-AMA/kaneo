import { useMutation, useQueryClient } from "@tanstack/react-query";
import createMilestone, {
  type CreateMilestoneRequest,
} from "@/fetchers/milestone/create-milestone";

function useCreateMilestone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createMilestone,
    onSuccess: (_created, variables: CreateMilestoneRequest) => {
      void queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });
}

export default useCreateMilestone;
