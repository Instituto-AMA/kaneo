import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { todayIn } from "../cycle/cycle-calendar";
import { ensureCycles } from "../cycle/ensure-cycles";
import { upsertActiveCycleSnapshots } from "../cycle/upsert-cycle-snapshot";
import db from "../database";
import {
  cycleTable,
  projectCycleSettingsTable,
  projectTable,
} from "../database/schema";
import { CYCLE_MAINTENANCE_LEASE, withJobLease } from "./leader-lock";

export async function runCycleMaintenance(
  now: Date = new Date(),
): Promise<{ degraded: boolean }> {
  return withJobLease(
    CYCLE_MAINTENANCE_LEASE,
    () => executeCycleMaintenance(now),
    () => ({ degraded: false }),
  );
}

async function executeCycleMaintenance(
  now: Date,
): Promise<{ degraded: boolean }> {
  let enabledProjects: { projectId: string; timeZone: string }[];
  try {
    enabledProjects = await db
      .select({
        projectId: projectCycleSettingsTable.projectId,
        timeZone: projectCycleSettingsTable.timeZone,
      })
      .from(projectCycleSettingsTable)
      .innerJoin(
        projectTable,
        eq(projectCycleSettingsTable.projectId, projectTable.id),
      )
      .where(
        and(
          eq(projectCycleSettingsTable.enabled, true),
          isNull(projectTable.archivedAt),
        ),
      );
  } catch (error) {
    console.error("cycles: maintenance project query failed", error);
    return { degraded: true };
  }

  let degraded = false;

  for (const { projectId, timeZone } of enabledProjects) {
    try {
      await ensureCycles(projectId, undefined, now);

      const today = todayIn(timeZone, now);
      const activeCycles = await db
        .select({ id: cycleTable.id })
        .from(cycleTable)
        .where(
          and(
            eq(cycleTable.projectId, projectId),
            isNull(cycleTable.closedAt),
            lte(cycleTable.startsOn, today),
            gt(cycleTable.endsOn, today),
          ),
        );

      await upsertActiveCycleSnapshots(
        db,
        activeCycles.map((cycle) => ({ id: cycle.id, day: today })),
      );
    } catch (error) {
      degraded = true;
      console.error(
        `cycles: maintenance failed for project ${projectId}`,
        error,
      );
    }
  }

  return { degraded };
}
