import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { taskTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { assertCycleInProject } from "../assert-cycle-in-project";
import { withLockedTask } from "./with-locked-task";

async function updateTaskCycle({
  id,
  cycleId,
}: {
  id: string;
  cycleId: string | null;
}) {
  const { after: updatedTask } = await withLockedTask(
    id,
    async (tx, existingTask) => {
      if (cycleId !== null) {
        await assertCycleInProject(cycleId, existingTask.projectId, tx);
      }

      const [updatedTask] = await tx
        .update(taskTable)
        .set({ cycleId })
        .where(eq(taskTable.id, id))
        .returning();

      if (!updatedTask) {
        throw new HTTPException(500, {
          message: "Failed to update task cycle",
        });
      }

      return updatedTask;
    },
  );

  // Cycles are not an activity field, so boards and cycle views refresh via project.updated.
  await publishEvent("project.updated", { projectId: updatedTask.projectId });

  return updatedTask;
}

export default updateTaskCycle;
