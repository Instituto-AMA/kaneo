import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  projectTable,
  taskRelationTable,
  taskTable,
} from "../../database/schema";
import { publishEvent } from "../../events";
import { assertProjectAccess } from "../../project-access/assert-project-access";

type BulkTask = { id: string; projectId: string };

/** Projects whose boards show a parent of any of the given tasks. */
async function parentProjectsOf(
  tx: Pick<typeof db, "selectDistinct">,
  taskIds: string[],
) {
  const rows = await tx
    .selectDistinct({ projectId: taskTable.projectId })
    .from(taskRelationTable)
    .innerJoin(taskTable, eq(taskRelationTable.sourceTaskId, taskTable.id))
    .where(
      and(
        inArray(taskRelationTable.targetTaskId, taskIds),
        eq(taskRelationTable.relationType, "subtask"),
      ),
    );
  return rows.map((row) => row.projectId);
}

/**
 * Hierarchy is a relation edge, so a new edge can close a loop. Walks up from
 * the new parent and refuses when a task being moved is one of its ancestors.
 */
async function assertNoCycle(
  tx: Pick<typeof db, "select">,
  parentId: string,
  movedIds: Set<string>,
) {
  const visited = new Set<string>([parentId]);
  let frontier = [parentId];
  while (frontier.length > 0) {
    const rows = await tx
      .select({ sourceTaskId: taskRelationTable.sourceTaskId })
      .from(taskRelationTable)
      .where(
        and(
          inArray(taskRelationTable.targetTaskId, frontier),
          eq(taskRelationTable.relationType, "subtask"),
        ),
      );
    frontier = [];
    for (const { sourceTaskId } of rows) {
      if (movedIds.has(sourceTaskId)) {
        throw new HTTPException(400, {
          message: "A task cannot become a subtask of its own subtask",
        });
      }
      if (visited.has(sourceTaskId)) continue;
      visited.add(sourceTaskId);
      frontier.push(sourceTaskId);
    }
  }
}

/**
 * Makes every task a subtask of `parentId`, replacing the parent it had.
 * A null parent turns the tasks back into top-level tasks.
 */
export async function bulkSetParent({
  tasks,
  parentId,
  userId,
  workspaceId,
}: {
  tasks: BulkTask[];
  parentId: string | null;
  userId: string;
  workspaceId: string;
}) {
  const taskIds = tasks.map((task) => task.id);

  if (parentId && taskIds.includes(parentId)) {
    throw new HTTPException(400, {
      message: "A task cannot be its own parent",
    });
  }

  const affectedProjects = await db.transaction(async (tx) => {
    const projects = new Set(tasks.map((task) => task.projectId));

    if (parentId) {
      const [parent] = await tx
        .select({ id: taskTable.id, projectId: taskTable.projectId })
        .from(taskTable)
        .innerJoin(projectTable, eq(taskTable.projectId, projectTable.id))
        .where(
          and(
            eq(taskTable.id, parentId),
            eq(projectTable.workspaceId, workspaceId),
          ),
        )
        .limit(1);
      if (!parent) {
        throw new HTTPException(404, { message: "Parent task not found" });
      }
      await assertProjectAccess(userId, parent.projectId);
      await assertNoCycle(tx, parentId, new Set(taskIds));
      projects.add(parent.projectId);
    }

    // Captured before the delete: boards of the previous parents must drop
    // the children from their counters.
    for (const projectId of await parentProjectsOf(tx, taskIds)) {
      projects.add(projectId);
    }

    await tx
      .delete(taskRelationTable)
      .where(
        and(
          inArray(taskRelationTable.targetTaskId, taskIds),
          eq(taskRelationTable.relationType, "subtask"),
        ),
      );

    if (parentId) {
      await tx.insert(taskRelationTable).values(
        taskIds.map((targetTaskId) => ({
          sourceTaskId: parentId,
          targetTaskId,
          relationType: "subtask",
        })),
      );
    }

    return [...projects];
  });

  for (const projectId of affectedProjects) {
    await publishEvent("task-relation.refresh", { projectId, userId });
  }

  return taskIds.length;
}
