import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import bulkUpdateTasks from "../../apps/api/src/task/controllers/bulk-update-tasks";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";

const publish = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("../../apps/api/src/events", () => ({ publishEvent: publish }));

beforeEach(async () => {
  await resetTestDatabase();
  vi.clearAllMocks();
});

async function seed(titles: string[]) {
  const { user, workspace } = await createWorkspaceMember();
  const { project } = await createProjectFixture({ workspaceId: workspace.id });
  const tasks = await db
    .insert(schema.taskTable)
    .values(
      titles.map((title, index) => ({
        projectId: project.id,
        title,
        status: "to-do",
        number: index + 1,
      })),
    )
    .returning();
  const byTitle = Object.fromEntries(tasks.map((task) => [task.title, task]));
  return { user, workspace, project, byTitle };
}

async function subtaskEdges() {
  const relations = await db.query.taskRelationTable.findMany();
  return relations
    .filter((relation) => relation.relationType === "subtask")
    .map((relation) => `${relation.sourceTaskId}>${relation.targetTaskId}`)
    .sort();
}

describe("bulk setParent", () => {
  it("moves tasks under the new parent, replacing the parent they had", async () => {
    const { user, project, byTitle } = await seed(["old", "new", "a", "b"]);
    await db.insert(schema.taskRelationTable).values({
      sourceTaskId: byTitle.old.id,
      targetTaskId: byTitle.a.id,
      relationType: "subtask",
    });

    const result = await bulkUpdateTasks({
      taskIds: [byTitle.a.id, byTitle.b.id],
      operation: "setParent",
      value: byTitle.new.id,
      userId: user.id,
    });

    expect(result).toEqual({ success: true, updatedCount: 2 });
    expect(await subtaskEdges()).toEqual(
      [
        `${byTitle.new.id}>${byTitle.a.id}`,
        `${byTitle.new.id}>${byTitle.b.id}`,
      ].sort(),
    );
    expect(publish).toHaveBeenCalledWith("task-relation.refresh", {
      projectId: project.id,
      userId: user.id,
    });
  });

  it("lifts tasks back to top level when the parent is null, keeping other relations", async () => {
    const { user, byTitle } = await seed(["parent", "a", "b"]);
    await db.insert(schema.taskRelationTable).values([
      {
        sourceTaskId: byTitle.parent.id,
        targetTaskId: byTitle.a.id,
        relationType: "subtask",
      },
      {
        sourceTaskId: byTitle.b.id,
        targetTaskId: byTitle.a.id,
        relationType: "blocks",
      },
    ]);

    await bulkUpdateTasks({
      taskIds: [byTitle.a.id],
      operation: "setParent",
      value: null,
      userId: user.id,
    });

    expect(await subtaskEdges()).toEqual([]);
    expect(await db.query.taskRelationTable.findMany()).toHaveLength(1);
  });

  it("refuses a parent that is the task itself or one of its own subtasks", async () => {
    const { user, byTitle } = await seed(["top", "middle", "leaf"]);
    await db.insert(schema.taskRelationTable).values([
      {
        sourceTaskId: byTitle.top.id,
        targetTaskId: byTitle.middle.id,
        relationType: "subtask",
      },
      {
        sourceTaskId: byTitle.middle.id,
        targetTaskId: byTitle.leaf.id,
        relationType: "subtask",
      },
    ]);
    const before = await subtaskEdges();

    await expect(
      bulkUpdateTasks({
        taskIds: [byTitle.top.id],
        operation: "setParent",
        value: byTitle.leaf.id,
        userId: user.id,
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      bulkUpdateTasks({
        taskIds: [byTitle.top.id],
        operation: "setParent",
        value: byTitle.top.id,
        userId: user.id,
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(await subtaskEdges()).toEqual(before);
  });

  it("does not adopt tasks into a parent from another workspace", async () => {
    const { user, byTitle } = await seed(["a"]);
    const other = await seed(["foreign"]);

    await expect(
      bulkUpdateTasks({
        taskIds: [byTitle.a.id],
        operation: "setParent",
        value: other.byTitle.foreign.id,
        userId: user.id,
      }),
    ).rejects.toMatchObject({ status: 404 });

    expect(await subtaskEdges()).toEqual([]);
  });
});
