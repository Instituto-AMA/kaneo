import { nullableResponseTimestamp, responseTimestamp, z } from "../openapi";
import { cycleCadenceSchema } from "./schema";

export const cycleSettingsSchema = z
  .object({
    projectId: z.string(),
    enabled: z.boolean(),
    cadence: cycleCadenceSchema,
    startWeekday: z.number().int().min(0).max(6),
    upcomingCount: z.number().int().min(1).max(6),
    timeZone: z.string(),
    createdAt: nullableResponseTimestamp,
    updatedAt: nullableResponseTimestamp,
  })
  .openapi("CycleSettings");

export const cycleProgressSchema = z
  .object({
    scopePoints: z.number().int().nonnegative(),
    scopeCount: z.number().int().nonnegative(),
    startedPoints: z.number().int().nonnegative(),
    startedCount: z.number().int().nonnegative(),
    completedPoints: z.number().int().nonnegative(),
    completedCount: z.number().int().nonnegative(),
    canceledPoints: z.number().int().nonnegative(),
    canceledCount: z.number().int().nonnegative(),
    carriedOverPoints: z.number().int().nonnegative(),
    carriedOverCount: z.number().int().nonnegative(),
    unestimatedCount: z.number().int().nonnegative(),
  })
  .openapi("CycleProgress");

export const cycleStatusSchema = z
  .enum(["current", "upcoming", "closed"])
  .openapi({
    description:
      "Lifecycle state relative to the project's configured time zone.",
  });

export const cycleSchema = z
  .object({
    id: z.string(),
    projectId: z.string(),
    number: z.number().int().positive(),
    name: z.string().nullable(),
    description: z.string().nullable(),
    startsOn: z
      .string()
      .openapi({ description: "Inclusive start date (YYYY-MM-DD)." }),
    endsOn: z
      .string()
      .openapi({ description: "Exclusive end date (YYYY-MM-DD)." }),
    isManual: z.boolean().openapi({
      description:
        "Whether start or end dates were manually customized rather than following automatic cadence.",
    }),
    isOff: z.boolean().openapi({
      description:
        "Whether this cycle represents an off/recess period skipped by tasks and velocity averages.",
    }),
    closedAt: nullableResponseTimestamp,
    createdAt: responseTimestamp,
  })
  .openapi("Cycle");

export const cycleWithProgressSchema = cycleSchema
  .extend({
    status: cycleStatusSchema,
    progress: cycleProgressSchema,
  })
  .openapi("CycleWithProgress");

export const projectCyclesResponseSchema = z
  .object({
    settings: cycleSettingsSchema,
    today: z.string().openapi({
      description:
        "Current calendar date in the project's configured time zone.",
    }),
    cycles: z.array(cycleWithProgressSchema),
  })
  .openapi("ProjectCycles");

export const cycleBurnupPointSchema = z
  .object({
    day: z.string(),
    scopePoints: z.number().int().nonnegative(),
    scopeCount: z.number().int().nonnegative(),
    startedPoints: z.number().int().nonnegative(),
    completedPoints: z.number().int().nonnegative(),
    completedCount: z.number().int().nonnegative(),
    unestimatedCount: z.number().int().nonnegative(),
  })
  .openapi("CycleBurnupPoint");

export const cycleBreakdownItemSchema = z
  .object({
    key: z.string(),
    label: z.string(),
    color: z.string().nullable(),
    image: z.string().nullable(),
    scopePoints: z.number().int().nonnegative(),
    scopeCount: z.number().int().nonnegative(),
    completedPoints: z.number().int().nonnegative(),
    completedCount: z.number().int().nonnegative(),
  })
  .openapi("CycleBreakdownItem");

export const cycleOutcomeTaskSchema = z
  .object({
    taskId: z.string(),
    number: z.number().nullable(),
    title: z.string(),
    status: z.string(),
    priority: z.string(),
    points: z.number().int().nonnegative().nullable(),
    assigneeId: z.string().nullable(),
    assigneeName: z.string().nullable(),
    assigneeImage: z.string().nullable(),
    milestoneId: z.string().nullable(),
    outcome: z.enum(["completed", "carried_over", "canceled"]),
    carriedToCycleId: z.string().nullable(),
    carriedToCycleNumber: z.number().int().positive().nullable(),
  })
  .openapi("CycleOutcomeTask");

export const cycleReportSchema = z
  .object({
    cycle: cycleWithProgressSchema,
    today: z.string(),
    initialScopePoints: z.number().int().nonnegative(),
    days: z.array(z.string()),
    series: z.array(cycleBurnupPointSchema),
    breakdown: z.object({
      assignees: z.array(cycleBreakdownItemSchema),
      priorities: z.array(cycleBreakdownItemSchema),
      milestones: z.array(cycleBreakdownItemSchema),
      labels: z.array(cycleBreakdownItemSchema),
    }),
    carriedOverTasks: z.array(cycleOutcomeTaskSchema),
    outcomes: z.array(cycleOutcomeTaskSchema),
  })
  .openapi("CycleReport");

export const workspaceInsightsCyclePointSchema = z
  .object({
    cycleId: z.string(),
    projectId: z.string(),
    projectName: z.string(),
    projectSlug: z.string(),
    projectIcon: z.string().nullable(),
    number: z.number().int().positive(),
    name: z.string().nullable(),
    startsOn: z.string(),
    endsOn: z.string(),
    closedAt: nullableResponseTimestamp,
    committedPoints: z.number().int().nonnegative(),
    completedPoints: z.number().int().nonnegative(),
    carriedOverPoints: z.number().int().nonnegative(),
    initialScopePoints: z.number().int().nonnegative(),
    scopeDeltaPoints: z.number().int(),
    movingAverageCompleted: z.number().nonnegative(),
  })
  .openapi("WorkspaceInsightsCyclePoint");

export const workspaceInsightsProjectSummarySchema = z
  .object({
    projectId: z.string(),
    projectName: z.string(),
    projectSlug: z.string(),
    projectIcon: z.string().nullable(),
    cycleCount: z.number().int().nonnegative(),
    averageVelocity: z.number().nonnegative(),
    completionRate: z.number().nonnegative(),
    carryOverRate: z.number().nonnegative(),
    totalScopeChangePoints: z.number().int(),
    scopeChangeRate: z.number(),
  })
  .openapi("WorkspaceInsightsProjectSummary");

export const workspaceInsightsPersonSummarySchema = z
  .object({
    assigneeId: z.string().nullable(),
    name: z.string().nullable(),
    image: z.string().nullable(),
    completedPoints: z.number().int().nonnegative(),
    completedTasks: z.number().int().nonnegative(),
  })
  .openapi("WorkspaceInsightsPersonSummary");

export const workspaceInsightsSchema = z
  .object({
    projects: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        icon: z.string().nullable(),
      }),
    ),
    cycles: z.array(workspaceInsightsCyclePointSchema),
    byProject: z.array(workspaceInsightsProjectSummarySchema),
    byPerson: z.array(workspaceInsightsPersonSummarySchema),
  })
  .openapi("WorkspaceInsights");
