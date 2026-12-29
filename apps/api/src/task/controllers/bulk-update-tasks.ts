import { nextTaskPosition } from "./next-task-position";
import { resolveTaskStatusColumn } from "./resolve-task-status-column";
import { queueStorageCleanup } from "../../storage/cleanup-queue";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  assetTable,
  labelTable,
  projectTable,
  taskTable,
  userTable,
  taskReminderSentTable,
  workspaceUserTable,
} from "../../database/schema";
import {
  validateAndParseDate,
  validateDateRange,
} from "../../utils/validate-dates";
import { publishEvent } from "../../events";
import { retryLabelTransaction } from "../../label/retry-label-transaction";
import { syncLabelToProviders } from "../../label/sync-label-to-providers";
import { removeLabelFromGitea } from "../../plugins/gitea/utils/sync-label-to-gitea";
import { removeLabelFromGitHub } from "../../plugins/github/utils/sync-label-to-github";
import { removeLabelFromGitlab } from "../../plugins/gitlab/utils/sync-label-to-gitlab";
import { assertAssignableUser } from "../../utils/assert-assignable-user";
import { publishTaskMutation } from "./task-mutation-effects";
import { getSubtaskParentProjects } from "../get-subtask-parent-projects";
import { assertValidPriority } from "../validate-task-fields";
import { assertMilestoneInProject } from "../assert-milestone-in-project";
import { assertCycleInProject } from "../assert-cycle-in-project";
import { assertValidEstimate } from "./update-task-estimate";
import { bulkSetParent } from "./bulk-set-parent";

type BulkOperation =
  | "updateStatus"
  | "updatePriority"
  | "updateAssignee"
  | "delete"
  | "addLabel"
  | "removeLabel"
  | "updateDueDate"
  | "updateMilestone"
  | "updateCycle"
  | "updateEstimate"
  | "setParent";

async function bulkUpdateTasks({
  taskIds,
  operation,
  value,
  userId,
}: {
  taskIds: string[];
  operation: BulkOperation;
  value?: string | null;
  userId: string;
}) {
  const tasks = await db
    .select({
      id: taskTable.id,
      title: taskTable.title,
      status: taskTable.status,
      priority: taskTable.priority,
      projectId: taskTable.projectId,
      userId: taskTable.userId,
      dueDate: taskTable.dueDate,
      workspaceId: projectTable.workspaceId,
    })
    .from(taskTable)
    .innerJoin(projectTable, eq(taskTable.projectId, projectTable.id))
    .where(inArray(taskTable.id, taskIds));

  if (tasks.length === 0) {
    throw new HTTPException(404, {
      message: "No tasks found",
    });
  }

  const workspaceIds = [...new Set(tasks.map((t) => t.workspaceId))];

  if (workspaceIds.length > 1) {
    throw new HTTPException(400, {
      message: "All tasks must belong to the same workspace",
    });
  }

  const workspaceId = workspaceIds[0];

  if (!workspaceId) {
    throw new HTTPException(400, {
      message: "Could not determine workspace",
    });
  }

  const [membership] = await db
    .select({ id: workspaceUserTable.id })
    .from(workspaceUserTable)
    .where(
      and(
        eq(workspaceUserTable.userId, userId),
        eq(workspaceUserTable.workspaceId, workspaceId),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new HTTPException(403, {
      message: "You don't have access to this workspace",
    });
  }

  const foundIds = tasks.map((t) => t.id);
  let updatedCount = 0;

  switch (operation) {
    case "updateStatus": {
      if (!value) {
        throw new HTTPException(400, { message: "Status value is required" });
      }
      const projectIds = [...new Set(tasks.map((t) => t.projectId))];

      const { updatedTasks, beforeById } = await db.transaction(async (tx) => {
        const destinations = new Map<string, string | null>();
        for (const projectId of projectIds) {
          destinations.set(
            projectId,
            await resolveTaskStatusColumn(tx, projectId, value),
          );
        }
        const before = await tx
          .select({
            id: taskTable.id,
            status: taskTable.status,
            columnId: taskTable.columnId,
            position: taskTable.position,
          })
          .from(taskTable)
          .where(inArray(taskTable.id, foundIds))
          .orderBy(asc(taskTable.id))
          .for("update");
        const beforeById = new Map(before.map((task) => [task.id, task]));
        const result: Array<{
          id: string;
          projectId: string;
          status: string;
          title: string;
          userId: string | null;
        }> = [];
        for (const projectId of projectIds) {
          const projectTaskIds = tasks
            .filter((task) => task.projectId === projectId)
            .map((task) => task.id);
          const columnId = destinations.get(projectId) ?? null;
          let nextPosition = await nextTaskPosition(
            tx,
            projectId,
            value,
            columnId,
          );
          const positionCases = projectTaskIds.map((taskId) => {
            const current = beforeById.get(taskId);
            const movedBucket =
              !current ||
              current.status !== value ||
              current.columnId !== columnId;
            const position = movedBucket
              ? nextPosition++
              : (current.position ?? 0);
            return sql`WHEN ${taskTable.id} = ${taskId} THEN ${position}::integer`;
          });
          const positionExpr = sql<number>`CASE ${sql.join(positionCases, sql` `)} ELSE ${taskTable.position} END`;
          const changed = await tx
            .update(taskTable)
            .set({
              status: value,
              columnId,
              position: positionExpr,
            })
            .where(
              and(
                inArray(taskTable.id, projectTaskIds),
                eq(taskTable.projectId, projectId),
              ),
            )
            .returning({
              id: taskTable.id,
              projectId: taskTable.projectId,
              status: taskTable.status,
              title: taskTable.title,
              userId: taskTable.userId,
            });
          if (changed.length !== projectTaskIds.length)
            throw new HTTPException(409, {
              message: "Tasks changed projects; retry the operation",
            });
          result.push(...changed);
        }
        return { updatedTasks: result, beforeById };
      });
      updatedCount = updatedTasks.length;
      const parentProjects = await getSubtaskParentProjects(foundIds);
      await publishEvent("subtask-parents.refresh", {
        projects: parentProjects,
      });
      for (const updatedTask of updatedTasks) {
        const before = beforeById.get(updatedTask.id)!;
        await publishTaskMutation(before, updatedTask, userId, {
          workspaceId,
          fields: ["status"],
          skipRelationRefresh: true,

          skipSubtaskParentRefresh: true,
        });
        if (before.status === updatedTask.status)
          await publishEvent("task.updated", {
            taskId: updatedTask.id,
            projectId: updatedTask.projectId,
            userId,
          });
      }
      for (const projectId of projectIds)
        await publishEvent("task-relation.refresh", { projectId, userId });
      break;
    }

    case "updatePriority": {
      if (!value) {
        throw new HTTPException(400, { message: "Priority value is required" });
      }
      assertValidPriority(value);

      const before = await db.transaction(async (tx) => {
        const locked = await tx
          .select({
            id: taskTable.id,
            projectId: taskTable.projectId,
            title: taskTable.title,
            userId: taskTable.userId,
            priority: taskTable.priority,
          })
          .from(taskTable)
          .where(inArray(taskTable.id, foundIds))
          .orderBy(asc(taskTable.id))
          .for("update");
        const originalProjects = new Map(
          tasks.map((task) => [task.id, task.projectId]),
        );
        if (
          locked.length !== foundIds.length ||
          locked.some(
            (task) => task.projectId !== originalProjects.get(task.id),
          )
        )
          throw new HTTPException(409, {
            message: "Tasks changed projects; retry the operation",
          });
        await tx
          .update(taskTable)
          .set({ priority: value })
          .where(inArray(taskTable.id, foundIds));
        return locked;
      });
      updatedCount = before.length;
      for (const task of before)
        await publishTaskMutation(
          task,
          {
            ...task,
            priority: value,
          },
          userId,
          { workspaceId, fields: ["priority"] },
        );
      break;
    }

    case "updateAssignee": {
      const assigneeId = value?.trim() || null;

      if (assigneeId) {
        await assertAssignableUser(
          assigneeId,
          workspaceId,
          tasks.map((task) => task.projectId),
        );
      }

      const assignee = assigneeId
        ? await db.query.userTable.findFirst({
            columns: { name: true },
            where: eq(userTable.id, assigneeId),
          })
        : undefined;
      const before = await db.transaction(async (tx) => {
        const locked = await tx
          .select({
            id: taskTable.id,
            projectId: taskTable.projectId,
            title: taskTable.title,
            userId: taskTable.userId,
          })
          .from(taskTable)
          .where(inArray(taskTable.id, foundIds))
          .orderBy(asc(taskTable.id))
          .for("update");
        const originalProjects = new Map(
          tasks.map((task) => [task.id, task.projectId]),
        );
        if (
          locked.length !== foundIds.length ||
          locked.some(
            (task) => task.projectId !== originalProjects.get(task.id),
          )
        )
          throw new HTTPException(409, {
            message: "Tasks changed projects; retry the operation",
          });
        await tx
          .update(taskTable)
          .set({ userId: assigneeId })
          .where(inArray(taskTable.id, foundIds));
        return locked;
      });
      updatedCount = before.length;
      for (const task of before)
        await publishTaskMutation(
          task,
          {
            ...task,
            userId: assigneeId,
          },
          userId,
          {
            workspaceId,
            fields: ["userId"],
            assigneeName: assignee?.name ?? null,
          },
        );
      break;
    }

    case "delete": {
      // Relations cascade away with the children, so capture parents first.
      const parentProjects = await getSubtaskParentProjects(foundIds);
      const result = await db.transaction(async (tx) => {
        const locked = await tx
          .select({ id: taskTable.id, projectId: taskTable.projectId })
          .from(taskTable)
          .where(inArray(taskTable.id, foundIds))
          .orderBy(asc(taskTable.id))
          .for("update");
        const originalProjects = new Map(
          tasks.map((task) => [task.id, task.projectId]),
        );
        if (
          locked.length !== foundIds.length ||
          locked.some(
            (task) => task.projectId !== originalProjects.get(task.id),
          )
        )
          throw new HTTPException(409, {
            message: "Tasks changed projects; retry the operation",
          });
        const assets = await tx
          .select({ objectKey: assetTable.objectKey })
          .from(assetTable)
          .where(inArray(assetTable.taskId, foundIds));
        await queueStorageCleanup(
          tx,
          assets.map((asset) => asset.objectKey),
        );
        return tx.delete(taskTable).where(inArray(taskTable.id, foundIds));
      });

      updatedCount = result.rowCount ?? foundIds.length;

      for (const task of tasks) {
        await publishEvent("task.deleted", {
          workspaceId,
          taskId: task.id,
          projectId: task.projectId,
          userId,
          title: task.title,
        });
      }
      await publishEvent("subtask-parents.refresh", {
        projects: parentProjects,
      });
      break;
    }

    case "addLabel": {
      if (!value) {
        throw new HTTPException(400, { message: "Label ID is required" });
      }

      const assigned = await retryLabelTransaction(
        () =>
          db.transaction(async (tx) => {
            const label = await tx.query.labelTable.findFirst({
              where: eq(labelTable.id, value),
            });

            if (!label) {
              throw new HTTPException(404, { message: "Label not found" });
            }

            if (label.deletionStartedAt) {
              throw new HTTPException(409, {
                message: "This label is being deleted",
              });
            }

            if (label.workspaceId && label.workspaceId !== workspaceId) {
              throw new HTTPException(400, {
                message: "Label and tasks must belong to the same workspace",
              });
            }

            const existingTasks = await tx
              .select({ id: taskTable.id })
              .from(taskTable)
              .where(inArray(taskTable.id, foundIds))
              .orderBy(asc(taskTable.id))
              .for("share");
            const existingTaskIds = new Set(existingTasks.map((t) => t.id));

            const insertedEntries: Array<{
              task: (typeof tasks)[number];
              label: typeof labelTable.$inferSelect;
            }> = [];
            for (const task of [...tasks].sort((a, b) =>
              a.id.localeCompare(b.id),
            )) {
              if (!existingTaskIds.has(task.id)) continue;
              const [inserted] = await tx
                .insert(labelTable)
                .values({
                  name: label.name,
                  color: label.color,
                  workspaceId: workspaceId,
                  taskId: task.id,
                })
                .onConflictDoNothing({
                  target: [labelTable.taskId, labelTable.name],
                })
                .returning();
              if (inserted) insertedEntries.push({ task, label: inserted });
            }
            return insertedEntries;
          }),
        () =>
          new HTTPException(409, {
            message: "Labels changed concurrently; retry the bulk assignment",
          }),
      );
      updatedCount = assigned.length;
      for (const { task, label: insertedLabel } of assigned) {
        syncLabelToProviders(task.id, insertedLabel.name, insertedLabel.color);
        await publishEvent("task.label_assigned", {
          label: insertedLabel,
          task,
          projectId: task.projectId,
          taskId: task.id,
          userId,
          type: "label_assigned",
        });
      }
      break;
    }

    case "removeLabel": {
      if (!value) {
        throw new HTTPException(400, { message: "Label ID is required" });
      }

      const label = await db.query.labelTable.findFirst({
        where: eq(labelTable.id, value),
      });

      if (!label) {
        throw new HTTPException(404, { message: "Label not found" });
      }

      if (label.workspaceId && label.workspaceId !== workspaceId) {
        throw new HTTPException(400, {
          message: "Label and tasks must belong to the same workspace",
        });
      }

      const deletedLabels = await db
        .delete(labelTable)
        .where(
          and(
            eq(labelTable.workspaceId, workspaceId),
            eq(labelTable.name, label.name),
            inArray(labelTable.taskId, foundIds),
          ),
        )
        .returning();

      updatedCount = deletedLabels.length;

      for (const deletedLabel of deletedLabels) {
        if (!deletedLabel.taskId) continue;

        removeLabelFromGitHub(deletedLabel.taskId, deletedLabel.name).catch(
          (error) => {
            console.error("Failed to remove label from GitHub:", error);
          },
        );
        removeLabelFromGitea(deletedLabel.taskId, deletedLabel.name).catch(
          (error) => {
            console.error("Failed to remove label from Gitea:", error);
          },
        );
        removeLabelFromGitlab(deletedLabel.taskId, deletedLabel.name).catch(
          (error) => {
            console.error("Failed to remove label from GitLab:", error);
          },
        );

        const task = tasks.find((t) => t.id === deletedLabel.taskId);
        if (!task) continue;

        await publishEvent("task.label_unassigned", {
          label: deletedLabel,
          task,
          projectId: task.projectId,
          taskId: deletedLabel.taskId,
          userId,
          type: "label_unassigned",
        });
      }
      break;
    }

    case "updateDueDate": {
      const parsedDate = value ? validateAndParseDate(value, "dueDate") : null;

      const { updatedTasks, beforeById } = await db.transaction(async (tx) => {
        const before = await tx
          .select({
            id: taskTable.id,
            projectId: taskTable.projectId,
            dueDate: taskTable.dueDate,
            startDate: taskTable.startDate,
          })
          .from(taskTable)
          .where(inArray(taskTable.id, foundIds))
          .orderBy(asc(taskTable.id))
          .for("update");
        const originalProjects = new Map(
          tasks.map((task) => [task.id, task.projectId]),
        );
        if (
          before.length !== foundIds.length ||
          before.some(
            (task) => task.projectId !== originalProjects.get(task.id),
          )
        )
          throw new HTTPException(409, {
            message: "Tasks changed projects; retry the operation",
          });
        for (const task of before)
          validateDateRange(task.startDate, parsedDate);
        const beforeById = new Map(before.map((task) => [task.id, task]));
        const changedIds = before
          .filter((task) => task.dueDate?.getTime() !== parsedDate?.getTime())
          .map((task) => task.id);
        if (changedIds.length)
          await tx
            .delete(taskReminderSentTable)
            .where(inArray(taskReminderSentTable.taskId, changedIds));
        const updatedTasks = await tx
          .update(taskTable)
          .set({ dueDate: parsedDate })
          .where(inArray(taskTable.id, foundIds))
          .returning({
            id: taskTable.id,
            projectId: taskTable.projectId,
            title: taskTable.title,
            dueDate: taskTable.dueDate,
          });
        return { updatedTasks, beforeById };
      });
      updatedCount = updatedTasks.length;
      for (const updatedTask of updatedTasks)
        await publishTaskMutation(
          beforeById.get(updatedTask.id)!,
          updatedTask,
          userId,
          { workspaceId, fields: ["dueDate"] },
        );
      break;
    }

    case "updateMilestone": {
      const milestoneId = value?.trim() || null;

      const projectIds = [...new Set(tasks.map((t) => t.projectId))];

      const milestoneProjectId = projectIds[0];
      if (milestoneId && (!milestoneProjectId || projectIds.length !== 1)) {
        throw new HTTPException(400, {
          message: "Milestone does not belong to the tasks' project",
        });
      }

      const updated = await db.transaction(async (tx) => {
        if (milestoneId && milestoneProjectId)
          await assertMilestoneInProject(milestoneId, milestoneProjectId, tx);

        return (
          tx
            .update(taskTable)
            .set({ milestoneId })
            // A task moved to another project meanwhile must not get this milestone.
            .where(
              and(
                inArray(taskTable.id, foundIds),
                inArray(taskTable.projectId, projectIds),
              ),
            )
            .returning({ id: taskTable.id })
        );
      });

      updatedCount = updated.length;

      for (const projectId of projectIds)
        await publishEvent("project.updated", { projectId });

      break;
    }

    case "updateCycle": {
      const cycleId = value?.trim() || null;

      const projectIds = [...new Set(tasks.map((t) => t.projectId))];
      const cycleProjectId = projectIds[0];

      if (cycleId && (!cycleProjectId || projectIds.length !== 1)) {
        throw new HTTPException(400, {
          message: "Cycle does not belong to the tasks' project",
        });
      }

      const updated = await db.transaction(async (tx) => {
        if (cycleId && cycleProjectId) {
          await assertCycleInProject(cycleId, cycleProjectId, tx);
        }

        return tx
          .update(taskTable)
          .set({ cycleId })
          .where(
            and(
              inArray(taskTable.id, foundIds),
              inArray(taskTable.projectId, projectIds),
            ),
          )
          .returning({ id: taskTable.id });
      });

      updatedCount = updated.length;

      for (const projectId of projectIds) {
        await publishEvent("project.updated", { projectId });
      }

      break;
    }

    case "updateEstimate": {
      let estimate: number | null = null;
      const trimmed = value?.trim() ?? "";
      if (value !== null && value !== undefined && trimmed !== "") {
        if (!/^-?\d+$/.test(trimmed)) {
          throw new HTTPException(400, {
            message: "Estimate must be an integer between 0 and 100",
          });
        }
        estimate = Number(trimmed);
        assertValidEstimate(estimate);
      }

      const projectIds = [...new Set(tasks.map((t) => t.projectId))];

      const updated = await db.transaction(async (tx) =>
        tx
          .update(taskTable)
          .set({ estimate })
          .where(
            and(
              inArray(taskTable.id, foundIds),
              inArray(taskTable.projectId, projectIds),
            ),
          )
          .returning({ id: taskTable.id }),
      );

      updatedCount = updated.length;

      for (const projectId of projectIds) {
        await publishEvent("project.updated", { projectId });
      }

      break;
    }

    case "setParent": {
      updatedCount = await bulkSetParent({
        tasks,
        parentId: value?.trim() || null,
        userId,
        workspaceId,
      });
      break;
    }

    default: {
      throw new HTTPException(400, {
        message: `Unknown operation "${operation}"`,
      });
    }
  }

  return { success: true, updatedCount };
}

export default bulkUpdateTasks;
