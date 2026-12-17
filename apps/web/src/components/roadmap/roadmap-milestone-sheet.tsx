import { MilestoneDetailsSheet } from "@/components/milestones/milestone-details-sheet";
import { milestoneBoardTasks } from "@/components/milestones/milestone-board-tasks";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import type { RoadmapProject } from "@/types/milestone";

type RoadmapMilestoneSheetProps = {
  /** The project the milestone belongs to; null closes the panel. */
  project: RoadmapProject | null;
  milestoneId: string | null;
  onClose: () => void;
  onSelectMilestone: (milestoneId: string) => void;
  onOpenTask: (projectId: string, taskId: string) => void;
};

/** The milestone details panel, opened from the roadmap. */
export function RoadmapMilestoneSheet({
  project,
  milestoneId,
  onClose,
  onSelectMilestone,
  onOpenTask,
}: RoadmapMilestoneSheetProps) {
  const { canUpdateProjects } = useWorkspacePermission();
  // The board is only fetched once a milestone is open.
  const { data: board, isLoading: isBoardLoading } = useGetTasks(
    project && milestoneId ? project.id : "",
  );
  const milestone =
    project?.milestones.find((m) => m.id === milestoneId) ?? null;

  return (
    <MilestoneDetailsSheet
      projectId={project?.id ?? ""}
      milestone={milestone}
      milestones={project?.milestones ?? []}
      tasks={milestoneBoardTasks(board, milestone?.id ?? null)}
      tasksLoading={Boolean(milestone && isBoardLoading)}
      canManage={canUpdateProjects()}
      onClose={onClose}
      onSelectMilestone={onSelectMilestone}
      onOpenTask={(taskId) => {
        if (!project) return;
        onClose();
        onOpenTask(project.id, taskId);
      }}
    />
  );
}
