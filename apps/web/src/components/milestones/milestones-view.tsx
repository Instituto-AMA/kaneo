import type { MilestonesMode } from "./milestones-mode";

export type MilestonesViewProps = {
  workspaceId: string;
  projectId: string;
  mode: MilestonesMode;
  onOpenTask: (taskId: string) => void;
};

// Placeholder: the milestones list (w4) and timeline (w5) briefs replace this body.
export function MilestonesView(_props: MilestonesViewProps) {
  return null;
}
