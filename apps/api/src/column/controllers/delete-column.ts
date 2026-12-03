import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  assetTable,
  columnTable,
  projectTable,
  taskTable,
} from "../../database/schema";
import { publishEvent } from "../../events";
import { queueStorageCleanup } from "../../storage/cleanup-queue";
import { nextTaskPosition } from "../../task/controllers/next-task-position";
import { publishTaskMutation } from "../../task/controllers/task-mutation-effects";
import { getSubtaskParentProjects } from "../../task/get-subtask-parent-projects";

export type DeleteColumnOptions = {
  deleteTasks?: boolean;
  moveToColumnId?: string;
  userId?: string;
};

async function deleteColumn(id: string, options: DeleteColumnOptions = {}) {
  const { deleteTasks = false, moveToColumnId, userId = "" } = options;

  if (deleteTasks && moveToColumnId) {
    throw new HTTPException(400, {
      message: "Specify either deleteTasks or moveToColumnId, not both",
    });
  }

  const outcome = await db.transaction(async (tx) => {
    // Lock before checking emptiness so queued deletes see committed inserts.
    const [column] = await tx
      .select()
      .from(columnTable)
      .where(eq(columnTable.id, id))
      .limit(1)
      .for("update");

    if (!column) {
      throw new HTTPException(404, { message: "Column not found" });
    }

    const [project] = await tx
      .select({ workspaceId: projectTable.workspaceId })
      .from(projectTable)
      .where(eq(projectTable.id, column.projectId))
      .limit(1);

    const columnTasks = await tx
      .select({
        id: taskTable.id,
        title: taskTable.title,
        status: taskTable.status,
        projectId: taskTable.projectId,
        userId: taskTable.userId,
        position: taskTable.position,
      })
      .from(taskTable)
      .where(
        or(
          eq(taskTable.columnId, id),
          and(
            eq(taskTable.projectId, column.projectId),
            isNull(taskTable.columnId),
            eq(taskTable.status, column.slug),
          ),
        ),
      )
      .orderBy(asc(taskTable.position), asc(taskTable.id))
      .for("update");

    if (columnTasks.length > 0 && !deleteTasks && !moveToColumnId) {
      throw new HTTPException(409, {
        message:
          "Cannot delete column that contains tasks. Move or delete tasks first.",
      });
    }

    let movedToSlug: string | null = null;
    let parentProjects: Awaited<ReturnType<typeof getSubtaskParentProjects>> =
      [];
    const taskIds = columnTasks.map((task) => task.id);

    if (columnTasks.length > 0 && moveToColumnId) {
      if (moveToColumnId === id) {
        throw new HTTPException(400, {
          message: "Destination column must be different from deleted column",
        });
      }

      const [targetColumn] = await tx
        .select()
        .from(columnTable)
        .where(
          and(
            eq(columnTable.id, moveToColumnId),
            eq(columnTable.projectId, column.projectId),
          ),
        )
        .limit(1)
        .for("update");

      if (!targetColumn) {
        throw new HTTPException(400, {
          message: "Destination column not found in this project",
        });
      }

      movedToSlug = targetColumn.slug;
      let position = await nextTaskPosition(
        tx,
        column.projectId,
        targetColumn.slug,
        targetColumn.id,
      );

      for (const task of columnTasks) {
        await tx
          .update(taskTable)
          .set({
            columnId: targetColumn.id,
            status: targetColumn.slug,
            position,
          })
          .where(eq(taskTable.id, task.id));
        position += 1;
      }
    } else if (columnTasks.length > 0 && deleteTasks) {
      parentProjects = await getSubtaskParentProjects(taskIds);
      const assets = await tx
        .select({ objectKey: assetTable.objectKey })
        .from(assetTable)
        .where(inArray(assetTable.taskId, taskIds));

      await queueStorageCleanup(
        tx,
        assets.map((asset) => asset.objectKey),
      );

      await tx.delete(taskTable).where(inArray(taskTable.id, taskIds));
    }

    await tx.delete(columnTable).where(eq(columnTable.id, id));
    return {
      column,
      workspaceId: project?.workspaceId ?? "",
      columnTasks,
      movedToSlug,
      parentProjects,
    };
  });

  if (outcome.columnTasks.length > 0 && outcome.movedToSlug) {
    const parentProjects = await getSubtaskParentProjects(
      outcome.columnTasks.map((task) => task.id),
    );
    if (parentProjects.length > 0) {
      await publishEvent("subtask-parents.refresh", {
        projects: parentProjects,
      });
    }
    for (const before of outcome.columnTasks) {
      await publishTaskMutation(
        before,
        { ...before, status: outcome.movedToSlug },
        userId,
        {
          workspaceId: outcome.workspaceId,
          fields: ["status"],
          skipRelationRefresh: true,
          skipSubtaskParentRefresh: true,
        },
      );
    }
    await publishEvent("task-relation.refresh", {
      projectId: outcome.column.projectId,
      userId,
    });
  } else if (outcome.columnTasks.length > 0 && deleteTasks) {
    for (const task of outcome.columnTasks) {
      await publishEvent("task.deleted", {
        workspaceId: outcome.workspaceId,
        taskId: task.id,
        projectId: task.projectId,
        userId,
        title: task.title,
      });
    }
    if (outcome.parentProjects.length > 0) {
      await publishEvent("subtask-parents.refresh", {
        projects: outcome.parentProjects,
      });
    }
  }

  await publishEvent("project.updated", {
    projectId: outcome.column.projectId,
  });

  return outcome.column;
}

export default deleteColumn;
