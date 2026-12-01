import { MilestoneList } from "@/components/milestones/milestone-list";
import type { MilestonesMode } from "@/components/milestones/milestones-mode";
import { MilestonesTimeline } from "@/components/milestones/milestones-timeline";

export type MilestonesViewProps = {
  workspaceId: string;
  projectId: string;
  mode: MilestonesMode;
  onOpenTask: (taskId: string) => void;
};

export function MilestonesView({
  workspaceId,
  projectId,
  mode,
  onOpenTask,
}: MilestonesViewProps) {
  if (mode === "timeline") {
    return (
      <MilestonesTimeline
        workspaceId={workspaceId}
        projectId={projectId}
        onOpenTask={onOpenTask}
      />
    );
  }

  return (
    <MilestoneList
      workspaceId={workspaceId}
      projectId={projectId}
      onOpenTask={onOpenTask}
    />
  );
}
