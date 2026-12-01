import type { MilestonesMode } from "./milestones-mode";

export type MilestonesToolbarProps = {
  projectId: string;
  mode: MilestonesMode;
  onModeChange: (mode: MilestonesMode) => void;
};

// Placeholder: the milestones list brief (w4) replaces this body.
export function MilestonesToolbar(_props: MilestonesToolbarProps) {
  return null;
}
