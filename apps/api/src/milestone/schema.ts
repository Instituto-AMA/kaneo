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

const checkpoints = z
  .array(
    z.object({
      id: z.string().max(64).optional().openapi({
        description: "Keep an existing checkpoint's id; omit it for a new one.",
      }),
      name: z.string().trim().min(1).max(120),
      date: isoDate,
    }),
  )
  .max(30)
  .openapi({
    description:
      "Named dates inside the milestone, shown as dots on its timeline bar. They may fall outside the start and target dates. The list replaces the stored one.",
  });

const blockedBy = z.array(z.string().min(1)).max(50).openapi({
  description:
    "Ids of milestones in the same project that block this one. The list replaces the stored one; a loop is refused.",
});

export const createMilestoneBody = z.object({
  name,
  description: z.string().max(10_000).nullable().optional(),
  startDate: isoDate.nullable().optional(),
  targetDate: isoDate.nullable().optional(),
  checkpoints: checkpoints.optional(),
  blockedBy: blockedBy.optional(),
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
    checkpoints: checkpoints.optional(),
    blockedBy: blockedBy.optional(),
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
