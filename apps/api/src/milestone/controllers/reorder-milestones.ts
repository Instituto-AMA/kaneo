import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { publishEvent } from "../../events";

async function reorderMilestones(
  projectId: string,
  milestones: Array<{ id: string; position: number }>,
) {
  await db.transaction(async (tx) => {
    for (const milestone of milestones) {
      const [row] = await tx
        .update(milestoneTable)
        .set({ position: milestone.position })
        .where(
          and(
            eq(milestoneTable.id, milestone.id),
            eq(milestoneTable.projectId, projectId),
          ),
        )
        .returning({ id: milestoneTable.id });

      if (!row) {
        throw new HTTPException(400, {
          message: "A milestone does not belong to this project",
        });
      }
    }
  });

  const updated = await db.query.milestoneTable.findMany({
    where: eq(milestoneTable.projectId, projectId),
    orderBy: (columns, { asc }) => [asc(columns.position)],
  });

  await publishEvent("project.updated", { projectId });

  return updated;
}

export default reorderMilestones;
