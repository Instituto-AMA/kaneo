import { pagingNumber, z } from "../openapi";
import { isValidTimeZone, parseIsoDate } from "./cycle-calendar";

export const projectIdParam = z.object({ projectId: z.string() });
export const cycleIdParam = z.object({ id: z.string() });
export const workspaceIdParam = z.object({ workspaceId: z.string() });

const isoDateOnly = z
  .string()
  .refine((value) => {
    try {
      parseIsoDate(value);
      return true;
    } catch {
      return false;
    }
  }, "Expected YYYY-MM-DD calendar date")
  .openapi({
    description: "Calendar date in YYYY-MM-DD format.",
    example: "2026-12-01",
  });

export const cycleCadenceSchema = z
  .enum(["week", "two_weeks", "month"])
  .openapi({
    description: "Cycle duration: 1 week, 2 weeks, or 1 calendar month.",
  });

export const updateCycleSettingsBody = z
  .object({
    enabled: z.boolean().optional().openapi({
      description:
        "Enable or disable automatic cycles for the project. Disabling preserves existing cycle history.",
    }),
    cadence: cycleCadenceSchema.optional(),
    startWeekday: z.number().int().min(0).max(6).optional().openapi({
      description:
        "Start day of the week from 0 (Sunday) to 6 (Saturday). Defaults to 1 (Monday). Ignored when cadence is month.",
    }),
    upcomingCount: z.number().int().min(1).max(6).optional().openapi({
      description:
        "Number of upcoming future cycles to keep pre-scheduled (1 to 6).",
    }),
    timeZone: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .refine(isValidTimeZone, "Invalid IANA time zone")
      .optional()
      .openapi({
        description: "IANA time zone identifier, e.g. America/Sao_Paulo.",
        example: "America/Sao_Paulo",
      }),
  })
  .openapi({
    description:
      "Only supplied fields are updated. Enabling or changing cadence reschedules future cycles that have not started yet.",
  });

export const updateCycleBody = z
  .object({
    name: z.string().max(200).nullable().optional().openapi({
      description:
        "Optional custom cycle title. Send null or empty string to fall back to Cycle {number}.",
    }),
    description: z.string().max(10_000).nullable().optional().openapi({
      description: "Optional cycle goal or description.",
    }),
    startsOn: isoDateOnly.optional().openapi({
      description:
        "Manual inclusive start date (YYYY-MM-DD) for an open cycle. Cascadingly reschedules following open cycles.",
    }),
    endsOn: isoDateOnly.optional().openapi({
      description:
        "Manual exclusive end date (YYYY-MM-DD) for an open cycle. Cascadingly reschedules following open cycles.",
    }),
    resetDates: z.boolean().optional().openapi({
      description:
        "Clear manual date customization so the cycle returns to the project's automatic cadence.",
    }),
    isOff: z.boolean().optional().openapi({
      description:
        "Mark an open cycle as an off/recess period. Open tasks in it automatically jump to the next active cycle, and an extra active cycle is queued.",
    }),
  })
  .openapi({
    description:
      "Update a cycle's title, description, manual dates (cascading to upcoming cycles), or off/recess status.",
  });

export const workspaceInsightsQuery = z.object({
  from: isoDateOnly.optional().openapi({
    description: "Include cycles ending after this date (YYYY-MM-DD).",
  }),
  to: isoDateOnly.optional().openapi({
    description: "Include cycles starting on or before this date (YYYY-MM-DD).",
  }),
  lastCycles: pagingNumber(1, 50).optional().openapi({
    description:
      "Limit each project to its N most recent closed cycles when no explicit date range is set.",
  }),
  projectIds: z.string().max(4000).optional().openapi({
    description:
      "Comma-separated project IDs to filter by, intersected with accessible projects.",
  }),
});
