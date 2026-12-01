import { useMutation, useQueryClient } from "@tanstack/react-query";
import reorderMilestones, {
  type ReorderMilestonesRequest,
} from "@/fetchers/milestone/reorder-milestones";
import type { MilestoneWithProgress } from "@/types/milestone";

function useReorderMilestones() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reorderMilestones,
    onMutate: async (variables: ReorderMilestonesRequest) => {
      await queryClient.cancelQueries({
        queryKey: ["milestones", variables.projectId],
      });

      const previous = queryClient.getQueryData<MilestoneWithProgress[]>([
        "milestones",
        variables.projectId,
      ]);
      const positions = new Map(
        variables.milestones.map((milestone) => [
          milestone.id,
          milestone.position,
        ]),
      );

      queryClient.setQueryData<MilestoneWithProgress[]>(
        ["milestones", variables.projectId],
        (existing) => {
          if (!existing) return existing;
          return existing
            .map((milestone) => {
              const position = positions.get(milestone.id);
              if (position === undefined) return milestone;
              return { ...milestone, position };
            })
            .sort((a, b) => a.position - b.position);
        },
      );

      return { previous };
    },
    onError: (_error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["milestones", variables.projectId],
          context.previous,
        );
      }
    },
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });
}

export default useReorderMilestones;
