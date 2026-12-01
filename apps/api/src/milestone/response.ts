import { nullableResponseTimestamp, responseTimestamp, z } from "../openapi";

export const milestoneSchema = z
  .object({
    id: z.string(),
    projectId: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    startDate: nullableResponseTimestamp,
    targetDate: nullableResponseTimestamp,
    checkpoints: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          date: z.string().openapi({ description: "ISO 8601 date-time." }),
        }),
      )
      .openapi({
        description:
          "Named dates inside the milestone, earliest first. They may fall outside the start and target dates.",
      }),
    position: z.number(),
    createdAt: responseTimestamp,
    updatedAt: responseTimestamp,
  })
  .openapi("Milestone");

export const milestoneProgressSchema = z
  .object({
    total: z.number().int().nonnegative().openapi({
      description: "Tasks in the milestone, leaving out canceled ones.",
    }),
    completed: z.number().int().nonnegative().openapi({
      description:
        "Tasks in a final column, or with status done or archived. Canceled tasks are not counted.",
    }),
    planned: z.number().int().nonnegative().openapi({
      description: "Tasks still in the backlog (status planned).",
    }),
    canceled: z.number().int().nonnegative().openapi({
      description:
        "Tasks in a final column named as canceled, such as Canceled or Duplicate. They are not part of total.",
    }),
  })
  .openapi("MilestoneProgress");

const blockedBy = z.array(z.string()).openapi({
  description:
    "Ids of the milestones in the same project that block this one: it should not start before they end.",
});

export const milestoneDetailSchema = milestoneSchema
  .extend({ blockedBy })
  .openapi("MilestoneDetail");

export const milestoneWithProgressSchema = milestoneSchema
  .extend({ blockedBy, progress: milestoneProgressSchema })
  .openapi("MilestoneWithProgress");

export const milestoneListSchema = z.array(milestoneWithProgressSchema);

export const reorderMilestonesResponseSchema = z.array(milestoneSchema);

export const roadmapProjectSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    icon: z.string().nullable(),
    startDate: nullableResponseTimestamp.openapi({
      description: "The earliest start date among the project's milestones.",
    }),
    targetDate: nullableResponseTimestamp.openapi({
      description: "The latest target date among the project's milestones.",
    }),
    progress: milestoneProgressSchema,
    milestones: z.array(milestoneWithProgressSchema),
  })
  .openapi("RoadmapProject");

export const roadmapSchema = z.array(roadmapProjectSchema).openapi("Roadmap");
