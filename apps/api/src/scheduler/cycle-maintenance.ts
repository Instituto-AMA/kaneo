import { and, eq, isNull } from "drizzle-orm";
import { ensureCycles } from "../cycle/ensure-cycles";
import db from "../database";
import { projectCycleSettingsTable, projectTable } from "../database/schema";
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
  let enabledProjects: { projectId: string }[];
  try {
    enabledProjects = await db
      .select({
        projectId: projectCycleSettingsTable.projectId,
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

  for (const { projectId } of enabledProjects) {
    try {
      // ensureCycles closes expired cycles, queues upcoming ones, and upserts
      // today's snapshot for active non-off cycles inside one transaction.
      await ensureCycles(projectId, undefined, now);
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
