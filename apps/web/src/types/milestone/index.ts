export type MilestoneProgress = {
  total: number;
  completed: number;
  planned: number;
};

export type Milestone = {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  startDate: string | null;
  targetDate: string | null;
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
