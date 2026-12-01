export type MilestoneProgress = {
  /** Tasks in the milestone, leaving out canceled ones. */
  total: number;
  completed: number;
  planned: number;
  /** Tasks in a canceled final column; not part of total. */
  canceled: number;
};

/** A named date inside a milestone; it may fall outside its range. */
export type MilestoneCheckpoint = {
  id: string;
  name: string;
  date: string;
};

/** A checkpoint as sent to the API: a new one has no id yet. */
export type MilestoneCheckpointInput = {
  id?: string;
  name: string;
  date: string;
};

export type Milestone = {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  startDate: string | null;
  targetDate: string | null;
  checkpoints: MilestoneCheckpoint[];
  /** Milestones of the same project that block this one. */
  blockedBy: string[];
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type MilestoneWithProgress = Milestone & { progress: MilestoneProgress };

export type RoadmapProject = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  startDate: string | null;
  targetDate: string | null;
  progress: MilestoneProgress;
  milestones: MilestoneWithProgress[];
};
