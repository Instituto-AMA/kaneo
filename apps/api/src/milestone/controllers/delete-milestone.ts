import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { publishEvent } from "../../events";

async function deleteMilestone(id: string) {
  // The task FK sets task.milestone_id to null, so the tasks survive.
  const [deleted] = await db
    .delete(milestoneTable)
    .where(eq(milestoneTable.id, id))
    .returning();

  if (!deleted) {
    throw new HTTPException(404, { message: "Milestone not found" });
  }

  await publishEvent("project.updated", { projectId: deleted.projectId });

  return deleted;
}

export default deleteMilestone;
