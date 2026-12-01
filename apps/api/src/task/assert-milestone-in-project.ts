import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type db from "../database";
import { milestoneTable } from "../database/schema";

export const MILESTONE_NOT_IN_PROJECT =
  "Milestone does not belong to this project";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// A milestone belongs to exactly one project, so a task may only point at a
// milestone of its own project. Call it inside the transaction that writes
// the task: the share lock makes a concurrent delete wait for that write
// instead of removing the milestone between this check and the insert.
export async function assertMilestoneInProject(
  milestoneId: string,
  projectId: string,
  tx: Transaction,
): Promise<void> {
  const [milestone] = await tx
    .select({ id: milestoneTable.id })
    .from(milestoneTable)
    .where(
      and(
        eq(milestoneTable.id, milestoneId),
        eq(milestoneTable.projectId, projectId),
      ),
    )
    .limit(1)
    .for("share");

  if (!milestone) {
    throw new HTTPException(400, { message: MILESTONE_NOT_IN_PROJECT });
  }
}
