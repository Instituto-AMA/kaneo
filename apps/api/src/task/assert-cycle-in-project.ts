import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type db from "../database";
import { cycleTable } from "../database/schema";

export const CYCLE_NOT_IN_PROJECT = "Cycle does not belong to this project";
export const CYCLE_CLOSED = "Cannot assign tasks to a closed cycle";
export const CYCLE_OFF = "Cannot assign tasks to an off cycle";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function assertCycleInProject(
  cycleId: string,
  projectId: string,
  tx: Transaction,
): Promise<void> {
  const [cycle] = await tx
    .select({
      id: cycleTable.id,
      closedAt: cycleTable.closedAt,
      isOff: cycleTable.isOff,
    })
    .from(cycleTable)
    .where(and(eq(cycleTable.id, cycleId), eq(cycleTable.projectId, projectId)))
    .limit(1)
    .for("share");

  if (!cycle) {
    throw new HTTPException(400, { message: CYCLE_NOT_IN_PROJECT });
  }

  if (cycle.closedAt !== null) {
    throw new HTTPException(400, { message: CYCLE_CLOSED });
  }

  if (cycle.isOff) {
    throw new HTTPException(400, { message: CYCLE_OFF });
  }
}
