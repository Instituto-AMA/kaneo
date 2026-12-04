import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import type { ProjectWithTasks } from "@/types/project";
import { useBoardProgress } from "./board-progress";
import { tasksQueryOptions } from "./tasks-query-options";

export function useCachedProject<T = ProjectWithTasks>(
  select?: (project: ProjectWithTasks) => T,
  projectIdOverride?: string,
) {
  const { projectId: routeProjectId = "" } = useParams({ strict: false });
  const projectId = projectIdOverride ?? routeProjectId;
  const queryClient = useQueryClient();
  const progress = useBoardProgress(projectId);
  return useQuery({
    ...tasksQueryOptions(queryClient, projectId),
    enabled: false,
    placeholderData: progress,
    select,
  }).data;
}
