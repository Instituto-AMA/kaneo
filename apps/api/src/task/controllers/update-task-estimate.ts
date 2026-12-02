import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { taskTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { withLockedTask } from "./with-locked-task";

export function assertValidEstimate(estimate: number | null | undefined): void {
  if (estimate === null || estimate === undefined) {
    return;
  }
  if (!Number.isInteger(estimate) || estimate < 0 || estimate > 100) {
    throw new HTTPException(400, {
      message: "Estimate must be an integer between 0 and 100",
    });
  }
}

async function updateTaskEstimate({
  id,
  estimate,
}: {
  id: string;
  estimate: number | null;
}) {
  assertValidEstimate(estimate);

  const { after: updatedTask } = await withLockedTask(id, async (tx) => {
    const [updatedTask] = await tx
      .update(taskTable)
      .set({ estimate })
      .where(eq(taskTable.id, id))
      .returning();

    if (!updatedTask) {
      throw new HTTPException(500, {
        message: "Failed to update task estimate",
      });
    }

    return updatedTask;
  });

  // Estimates do not emit activity items; boards and cycle stats refresh via project.updated.
  await publishEvent("project.updated", { projectId: updatedTask.projectId });

  return updatedTask;
}

export default updateTaskEstimate;
