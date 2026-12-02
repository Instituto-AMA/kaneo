export type CycleCadence = "week" | "two_weeks" | "month";

export type CycleStatus = "current" | "upcoming" | "closed";

export type CycleSettings = {
  projectId: string;
  enabled: boolean;
  cadence: CycleCadence;
  startWeekday: number;
  upcomingCount: number;
  timeZone: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CycleProgress = {
  scopePoints: number;
  scopeCount: number;
  startedPoints: number;
  startedCount: number;
  completedPoints: number;
  completedCount: number;
  canceledPoints: number;
  canceledCount: number;
  carriedOverPoints: number;
  carriedOverCount: number;
  unestimatedCount: number;
};

export type Cycle = {
  id: string;
  projectId: string;
  number: number;
  name: string | null;
  description: string | null;
  startsOn: string;
  endsOn: string;
  isManual: boolean;
  isOff: boolean;
  closedAt: string | null;
  createdAt: string;
};

export type CycleWithProgress = Cycle & {
  status: CycleStatus;
  progress: CycleProgress;
};

export type ProjectCyclesResponse = {
  settings: CycleSettings;
  today: string;
  cycles: CycleWithProgress[];
};

export type CycleBurnupPoint = {
  day: string;
  scopePoints: number;
  scopeCount: number;
  startedPoints: number;
  completedPoints: number;
  completedCount: number;
  unestimatedCount: number;
};

export type CycleBreakdownItem = {
  key: string;
  label: string;
  color: string | null;
  image: string | null;
  scopePoints: number;
  scopeCount: number;
  completedPoints: number;
  completedCount: number;
};

export type CycleOutcomeTask = {
  taskId: string;
  number: number | null;
  title: string;
  status: string;
  priority: string;
  points: number | null;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeImage: string | null;
  milestoneId: string | null;
  outcome: "completed" | "carried_over" | "canceled";
  carriedToCycleId: string | null;
  carriedToCycleNumber: number | null;
};

export type CycleReport = {
  cycle: CycleWithProgress;
  today: string;
  initialScopePoints: number;
  days: string[];
  series: CycleBurnupPoint[];
  breakdown: {
    assignees: CycleBreakdownItem[];
    priorities: CycleBreakdownItem[];
    milestones: CycleBreakdownItem[];
    labels: CycleBreakdownItem[];
  };
  carriedOverTasks: CycleOutcomeTask[];
  outcomes: CycleOutcomeTask[];
};

export type WorkspaceInsightsCyclePoint = {
  cycleId: string;
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectIcon: string | null;
  number: number;
  name: string | null;
  startsOn: string;
  endsOn: string;
  closedAt: string | null;
  committedPoints: number;
  completedPoints: number;
  carriedOverPoints: number;
  initialScopePoints: number;
  scopeDeltaPoints: number;
  movingAverageCompleted: number;
};

export type WorkspaceInsightsProjectSummary = {
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectIcon: string | null;
  cycleCount: number;
  averageVelocity: number;
  completionRate: number;
  carryOverRate: number;
  totalScopeChangePoints: number;
  scopeChangeRate: number;
};

export type WorkspaceInsightsPersonSummary = {
  assigneeId: string | null;
  name: string | null;
  image: string | null;
  completedPoints: number;
  completedTasks: number;
};

export type WorkspaceInsightsResponse = {
  projects: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  }[];
  cycles: WorkspaceInsightsCyclePoint[];
  byProject: WorkspaceInsightsProjectSummary[];
  byPerson: WorkspaceInsightsPersonSummary[];
};
