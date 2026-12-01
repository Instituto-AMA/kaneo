import { z } from "../openapi";

export const projectIdParam = z.object({ projectId: z.string() });

export const milestoneIdParam = z.object({ id: z.string() });

export const workspaceIdParam = z.object({ workspaceId: z.string() });

const name = z.string().trim().min(1).max(200).openapi({
  description:
    "Shown on the milestone list, the task picker and the timelines.",
});

const isoDate = z.string().openapi({
  description: "ISO 8601 date or date-time. Stored as a timestamp.",
  example: "2026-12-15T00:00:00.000Z",
});

export const createMilestoneBody = z.object({
  name,
  description: z.string().max(10_000).nullable().optional(),
  startDate: isoDate.nullable().optional(),
  targetDate: isoDate.nullable().optional(),
});

export const updateMilestoneBody = z
  .object({
    name: name.optional(),
    description: z.string().max(10_000).nullable().optional(),
    startDate: isoDate.nullable().optional().openapi({
      description: "Send null to clear the start date.",
    }),
    targetDate: isoDate.nullable().optional().openapi({
      description: "Send null to clear the target date.",
    }),
  })
  .openapi({
    description:
      "Only the fields sent change. The start date can't be after the target date.",
  });

export const reorderMilestonesBody = z.object({
  milestones: z
    .array(z.object({ id: z.string(), position: z.number().int().min(0) }))
    .max(500),
});
