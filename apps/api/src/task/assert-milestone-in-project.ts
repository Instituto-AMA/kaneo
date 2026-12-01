import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { milestoneTable } from "../database/schema";

export const MILESTONE_NOT_IN_PROJECT =
  "Milestone does not belong to this project";

// A milestone belongs to exactly one project, so a task may only point at a
// milestone of its own project.
export async function assertMilestoneInProject(
  milestoneId: string,
  projectId: string,
  tx: Pick<typeof db, "select"> = db,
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
    .limit(1);

  if (!milestone) {
    throw new HTTPException(400, { message: MILESTONE_NOT_IN_PROJECT });
  }
}
