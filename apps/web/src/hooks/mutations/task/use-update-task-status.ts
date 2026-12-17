import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateTaskStatus from "@/fetchers/task/update-task-status";
import {
  getBoardCacheVersion,
  markBoardCacheChanged,
} from "@/lib/board-cache-version";
import { invalidateMyWork } from "@/lib/invalidate-my-work";
import { isPerTaskRelationQuery } from "@/lib/relation-query-keys";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";
import type Task from "@/types/task";

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: Task) => updateTaskStatus(task.id, task),
    onMutate: (task: Task) => {
      markBoardCacheChanged(queryClient, task.projectId, task.id);
      return {
        version: getBoardCacheVersion(queryClient, task.projectId, task.id),
      };
    },
    onSuccess: (updated, variables, context) => {
      updateBoardTaskCache(
        queryClient,
        variables.projectId,
        variables.id,
        {
          status: updated.status,
          position: updated.position,
        },
        context?.version,
      );
      queryClient.setQueryData<Task | undefined>(
        ["task", variables.id],
        (current) =>
          current
            ? {
                ...current,
                status: updated.status,
                position: updated.position,
              }
            : current,
      );
      invalidateMyWork(queryClient);
      queryClient.invalidateQueries({
        queryKey: ["task", variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["tasks", variables.projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });
      // Milestone progress counts completed and planned tasks by status.
      queryClient.invalidateQueries({
        queryKey: ["milestones", variables.projectId],
      });
      queryClient.invalidateQueries({ queryKey: ["roadmap"] });
      queryClient.invalidateQueries({
        queryKey: ["cycles", variables.projectId],
      });
      queryClient.invalidateQueries({ queryKey: ["cycle-report"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-insights"] });
      queryClient.invalidateQueries({
        queryKey: ["activities", variables.id],
      });
      // Per-task relation responses embed the linked tasks' status and
      // assignee, so they stale here; the project-scoped query returns edges
      // alone and does not.
      queryClient.invalidateQueries({ predicate: isPerTaskRelationQuery });
    },
  });
}
