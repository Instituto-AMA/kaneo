import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { withLockedTask } from "./with-locked-task";
import { taskTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { assertMilestoneInProject } from "../assert-milestone-in-project";

async function updateTaskMilestone({
  id,
  milestoneId,
}: {
  id: string;
  milestoneId: string | null;
  currentUserId: string;
}) {
  const { after: updatedTask } = await withLockedTask(
    id,
    async (tx, existingTask) => {
      if (milestoneId !== null) {
        await assertMilestoneInProject(milestoneId, existingTask.projectId, tx);
      }

      const [updatedTask] = await tx
        .update(taskTable)
        .set({ milestoneId })
        .where(eq(taskTable.id, id))
        .returning();

      if (!updatedTask) {
        throw new HTTPException(500, {
          message: "Failed to update task milestone",
        });
      }

      return updatedTask;
    },
  );

  // Milestones are not an activity field, so no task mutation is published;
  // boards and milestone lists refresh on the project event.
  await publishEvent("project.updated", { projectId: updatedTask.projectId });

  return updatedTask;
}

export default updateTaskMilestone;
