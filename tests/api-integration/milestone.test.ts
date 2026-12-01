import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { mockAuthenticatedSession } from "./helpers/auth";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";
import { addWorkspaceMember } from "./helpers/project-access/add-workspace-member";
import { restrictToProjects } from "./helpers/project-access/restrict-to-projects";

describe("milestones API", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  async function createFixture(role = "admin") {
    const member = await createWorkspaceMember({ role });

    const { project, columns } = await createProjectFixture({
      workspaceId: member.workspace.id,
    });

    mockAuthenticatedSession(member.user);

    const { app } = createApp();

    return {
      member,
      project,
      columns,
      app,
    };
  }

  async function createMilestone(
    app: ReturnType<typeof createApp>["app"],
    projectId: string,
    body: {
      name: string;
      description?: string;
      startDate?: string;
      targetDate?: string;
      checkpoints?: { id?: string; name: string; date: string }[];
      blockedBy?: string[];
    },
  ) {
    const response = await app.request(`/api/milestone/project/${projectId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const responseBody = await response.text();

    expect(response.status, `Milestone creation failed: ${responseBody}`).toBe(
      200,
    );

    return JSON.parse(responseBody);
  }

  async function insertTask(
    projectId: string,
    values: {
      title: string;
      status: string;
      columnId: string | null;
      milestoneId?: string;
      number: number;
    },
  ) {
    const [task] = await db
      .insert(schema.taskTable)
      .values({
        projectId,
        title: values.title,
        status: values.status,
        columnId: values.columnId,
        milestoneId: values.milestoneId ?? null,
        number: values.number,
        position: 0,
      })
      .returning();

    if (!task) {
      throw new Error("Failed to insert task");
    }

    return task;
  }

  it("creates milestones and lists them ordered by position", async () => {
    const { app, project } = await createFixture();

    await createMilestone(app, project.id, { name: "Alpha" });
    await createMilestone(app, project.id, { name: "Beta" });

    const listResponse = await app.request(
      `/api/milestone/project/${project.id}`,
    );

    const listBody = await listResponse.text();

    expect(listResponse.status, `List failed: ${listBody}`).toBe(200);

    const milestones = JSON.parse(listBody);

    expect(milestones).toHaveLength(2);
    expect(milestones.map((milestone) => milestone.name)).toEqual([
      "Alpha",
      "Beta",
    ]);
    expect(milestones[0].position).toBeLessThan(milestones[1].position);

    for (const milestone of milestones) {
      expect(milestone.progress).toEqual({
        total: 0,
        completed: 0,
        planned: 0,
        canceled: 0,
      });
    }
  });

  it("counts milestone progress from its tasks", async () => {
    const { app, project, columns } = await createFixture();

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });

    await insertTask(project.id, {
      title: "Done task",
      status: columns.done.slug,
      columnId: columns.done.id,
      milestoneId: milestone.id,
      number: 1,
    });
    await insertTask(project.id, {
      title: "Planned task",
      status: "planned",
      columnId: null,
      milestoneId: milestone.id,
      number: 2,
    });
    await insertTask(project.id, {
      title: "To do task",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      milestoneId: milestone.id,
      number: 3,
    });

    const [canceledColumn, wontDoColumn] = await db
      .insert(schema.columnTable)
      .values([
        // A suffixed slug, as a second column named Canceled would get.
        {
          projectId: project.id,
          name: "Canceled",
          slug: "canceled-2",
          position: 10,
          isFinal: true,
        },
        // Not final: a canceled name alone does not drop the task.
        {
          projectId: project.id,
          name: "Won't do",
          slug: "won-t-do",
          position: 11,
          isFinal: false,
        },
      ])
      .returning();
    await insertTask(project.id, {
      title: "Canceled task",
      status: canceledColumn.slug,
      columnId: canceledColumn.id,
      milestoneId: milestone.id,
      number: 4,
    });
    await insertTask(project.id, {
      title: "Parked task",
      status: wontDoColumn.slug,
      columnId: wontDoColumn.id,
      milestoneId: milestone.id,
      number: 5,
    });

    const listResponse = await app.request(
      `/api/milestone/project/${project.id}`,
    );

    const listBody = await listResponse.text();

    expect(listResponse.status, `List failed: ${listBody}`).toBe(200);

    const milestones = JSON.parse(listBody);

    expect(milestones).toHaveLength(1);
    expect(milestones[0].progress).toEqual({
      total: 4,
      completed: 1,
      planned: 1,
      canceled: 1,
    });
  });

  it("stores checkpoints sorted by date, even past the target date, and replaces them on update", async () => {
    const { app, project, member } = await createFixture();

    const milestone = await createMilestone(app, project.id, {
      name: "Pilot",
      startDate: "2026-11-01T12:00:00.000Z",
      targetDate: "2026-11-30T12:00:00.000Z",
      checkpoints: [
        { name: "Cutover", date: "2026-12-10T12:00:00.000Z" },
        { name: "Migration starts", date: "2026-11-15T12:00:00.000Z" },
      ],
    });

    expect(
      milestone.checkpoints.map(({ name }: { name: string }) => name),
    ).toEqual(["Migration starts", "Cutover"]);
    expect(milestone.checkpoints[1].date).toBe("2026-12-10T12:00:00.000Z");
    const kept = milestone.checkpoints[0];
    expect(kept.id).toEqual(expect.any(String));

    const updateResponse = await app.request(`/api/milestone/${milestone.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkpoints: [
          { id: kept.id, name: "Migration starts", date: kept.date },
          { name: "Go-live", date: "2026-11-28T12:00:00.000Z" },
        ],
      }),
    });
    const updated = JSON.parse(await updateResponse.text());

    expect(updateResponse.status).toBe(200);
    expect(updated.checkpoints).toEqual([
      { id: kept.id, name: "Migration starts", date: kept.date },
      {
        id: expect.any(String),
        name: "Go-live",
        date: "2026-11-28T12:00:00.000Z",
      },
    ]);

    const invalidResponse = await app.request(
      `/api/milestone/${milestone.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkpoints: [{ name: "Broken", date: "not a date" }],
        }),
      },
    );
    expect(invalidResponse.status).toBe(400);

    const roadmapResponse = await app.request(
      `/api/milestone/workspace/${member.workspace.id}/roadmap`,
    );
    const roadmap = JSON.parse(await roadmapResponse.text());
    expect(roadmap[0].milestones[0].checkpoints).toHaveLength(2);
  });

  it("stores which milestones block another and refuses loops, itself and other projects", async () => {
    const { app, project, member } = await createFixture();
    const alpha = await createMilestone(app, project.id, { name: "Alpha" });
    const beta = await createMilestone(app, project.id, {
      name: "Beta",
      blockedBy: [alpha.id],
    });
    expect(beta.blockedBy).toEqual([alpha.id]);

    const put = (id: string, body: unknown) =>
      app.request(`/api/milestone/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

    const gamma = await createMilestone(app, project.id, {
      name: "Gamma",
      blockedBy: [beta.id],
    });

    // Alpha -> Beta -> Gamma, so Gamma can't block Alpha.
    const loop = await put(alpha.id, { blockedBy: [gamma.id] });
    expect(loop.status).toBe(400);
    expect(await loop.text()).toContain("loop");

    expect((await put(alpha.id, { blockedBy: [alpha.id] })).status).toBe(400);

    const { project: other } = await createProjectFixture({
      workspaceId: member.workspace.id,
    });
    const foreign = await createMilestone(app, other.id, { name: "Foreign" });
    expect((await put(alpha.id, { blockedBy: [foreign.id] })).status).toBe(400);

    // A rename leaves the dependencies alone.
    const renamed = JSON.parse(
      await (await put(gamma.id, { name: "Gamma 2" })).text(),
    );
    expect(renamed.blockedBy).toEqual([beta.id]);

    const list = async () =>
      JSON.parse(
        await (
          await app.request(`/api/milestone/project/${project.id}`)
        ).text(),
      ) as { name: string; blockedBy: string[] }[];
    expect(
      Object.fromEntries((await list()).map((m) => [m.name, m.blockedBy])),
    ).toEqual({ Alpha: [], Beta: [alpha.id], "Gamma 2": [beta.id] });

    const deleted = await app.request(`/api/milestone/${alpha.id}`, {
      method: "DELETE",
    });
    expect(deleted.status).toBe(200);
    expect(
      Object.fromEntries((await list()).map((m) => [m.name, m.blockedBy])),
    ).toEqual({ Beta: [], "Gamma 2": [beta.id] });
  });

  it("rejects a start date after the target date and applies a partial update", async () => {
    const { app, project } = await createFixture();

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
      description: "Original description",
      startDate: "2026-01-10T00:00:00.000Z",
      targetDate: "2026-02-01T00:00:00.000Z",
    });

    const milestoneUrl = `/api/milestone/${milestone.id}`;

    const invalidResponse = await app.request(milestoneUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: "2026-03-01T00:00:00.000Z",
        targetDate: "2026-02-01T00:00:00.000Z",
      }),
    });

    const invalidBody = await invalidResponse.text();

    expect(
      invalidResponse.status,
      `Expected 400, got ${invalidResponse.status}: ${invalidBody}`,
    ).toBe(400);

    const updateResponse = await app.request(milestoneUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: "Renamed milestone" }),
    });

    const updateBody = await updateResponse.text();

    expect(updateResponse.status, `Update failed: ${updateBody}`).toBe(200);

    const updated = JSON.parse(updateBody);

    expect(updated.name).toBe("Renamed milestone");
    expect(updated.description).toBe("Original description");
    expect(new Date(updated.startDate).toISOString()).toBe(
      new Date(milestone.startDate).toISOString(),
    );
    expect(new Date(updated.targetDate).toISOString()).toBe(
      new Date(milestone.targetDate).toISOString(),
    );
  });

  it("keeps the task and clears its milestone when the milestone is deleted", async () => {
    const { app, project, columns } = await createFixture();

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });

    const task = await insertTask(project.id, {
      title: "Task in a milestone",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      milestoneId: milestone.id,
      number: 1,
    });

    const deleteResponse = await app.request(`/api/milestone/${milestone.id}`, {
      method: "DELETE",
    });

    const deleteBody = await deleteResponse.text();

    expect(deleteResponse.status, `Delete failed: ${deleteBody}`).toBe(200);

    const [row] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, task.id));

    expect(row).toBeDefined();
    expect(row?.milestoneId).toBeNull();
  });

  it("reorders milestones and rejects a milestone from another project", async () => {
    const { app, project } = await createFixture();

    const first = await createMilestone(app, project.id, { name: "Alpha" });
    const second = await createMilestone(app, project.id, { name: "Beta" });

    const other = await createProjectFixture({
      workspaceId: project.workspaceId,
    });

    const foreign = await createMilestone(app, other.project.id, {
      name: "Foreign",
    });

    const reorderResponse = await app.request(
      `/api/milestone/project/${project.id}/reorder`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          milestones: [
            { id: second.id, position: 0 },
            { id: first.id, position: 1 },
          ],
        }),
      },
    );

    const reorderBody = await reorderResponse.text();

    expect(reorderResponse.status, `Reorder failed: ${reorderBody}`).toBe(200);

    const reordered = JSON.parse(reorderBody);

    expect(reordered.map((milestone) => milestone.id)).toEqual([
      second.id,
      first.id,
    ]);

    const listResponse = await app.request(
      `/api/milestone/project/${project.id}`,
    );

    const listBody = await listResponse.text();

    expect(listResponse.status, `List failed: ${listBody}`).toBe(200);

    const listedIds = JSON.parse(listBody).map((milestone) => milestone.id);

    expect(listedIds).toEqual([second.id, first.id]);

    const foreignResponse = await app.request(
      `/api/milestone/project/${project.id}/reorder`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          milestones: [
            { id: foreign.id, position: 0 },
            { id: first.id, position: 1 },
          ],
        }),
      },
    );

    const foreignBody = await foreignResponse.text();

    expect(
      foreignResponse.status,
      `Expected 400, got ${foreignResponse.status}: ${foreignBody}`,
    ).toBe(400);
  });

  it("lets a member assign a milestone to a task but not create milestones", async () => {
    const { app, project, columns, member } = await createFixture("member");

    const admin = await addWorkspaceMember(member.workspace.id, "admin");

    mockAuthenticatedSession(admin);

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });

    const task = await insertTask(project.id, {
      title: "Task of a member",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 1,
    });

    mockAuthenticatedSession(member.user);

    const createResponse = await app.request(
      `/api/milestone/project/${project.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Forbidden milestone" }),
      },
    );

    const createBody = await createResponse.text();

    expect(
      createResponse.status,
      `Expected 403, got ${createResponse.status}: ${createBody}`,
    ).toBe(403);

    const assignResponse = await app.request(`/api/task/milestone/${task.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ milestoneId: milestone.id }),
    });

    const assignBody = await assignResponse.text();

    expect(assignResponse.status, `Assign failed: ${assignBody}`).toBe(200);

    const [row] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, task.id));

    expect(row?.milestoneId).toBe(milestone.id);
  });

  it("rejects a milestone from another project and clears the milestone", async () => {
    const { app, project, columns } = await createFixture();

    const other = await createProjectFixture({
      workspaceId: project.workspaceId,
    });

    const foreign = await createMilestone(app, other.project.id, {
      name: "Foreign",
    });

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });

    const task = await insertTask(project.id, {
      title: "Task with a milestone",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      milestoneId: milestone.id,
      number: 1,
    });

    const foreignResponse = await app.request(
      `/api/task/milestone/${task.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ milestoneId: foreign.id }),
      },
    );

    const foreignBody = await foreignResponse.text();

    expect(
      foreignResponse.status,
      `Expected 400, got ${foreignResponse.status}: ${foreignBody}`,
    ).toBe(400);

    const clearResponse = await app.request(`/api/task/milestone/${task.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ milestoneId: null }),
    });

    const clearBody = await clearResponse.text();

    expect(clearResponse.status, `Clear failed: ${clearBody}`).toBe(200);

    const cleared = JSON.parse(clearBody);

    expect(cleared.milestoneId).toBeNull();

    const [row] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, task.id));

    expect(row?.milestoneId).toBeNull();
  });

  it("bulk sets a milestone only inside the tasks' project and clears it", async () => {
    const { app, project, columns } = await createFixture();

    const other = await createProjectFixture({
      workspaceId: project.workspaceId,
    });

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });
    const foreign = await createMilestone(app, other.project.id, {
      name: "Foreign",
    });

    const first = await insertTask(project.id, {
      title: "First",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 1,
    });
    const second = await insertTask(project.id, {
      title: "Second",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 2,
    });
    const elsewhere = await insertTask(other.project.id, {
      title: "Elsewhere",
      status: other.columns.todo.slug,
      columnId: other.columns.todo.id,
      number: 1,
    });

    const bulk = (taskIds: string[], value: string | null) =>
      app.request("/api/task/bulk", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          taskIds,
          operation: "updateMilestone",
          value,
        }),
      });

    const foreignResponse = await bulk([first.id, second.id], foreign.id);
    expect(foreignResponse.status).toBe(400);

    const mixedResponse = await bulk([first.id, elsewhere.id], milestone.id);
    expect(mixedResponse.status).toBe(400);

    const setResponse = await bulk([first.id, second.id], milestone.id);
    const setBody = await setResponse.text();
    expect(setResponse.status, `Bulk set failed: ${setBody}`).toBe(200);

    const assigned = await db
      .select({ milestoneId: schema.taskTable.milestoneId })
      .from(schema.taskTable)
      .where(eq(schema.taskTable.projectId, project.id));
    expect(assigned.map((row) => row.milestoneId)).toEqual([
      milestone.id,
      milestone.id,
    ]);

    const clearResponse = await bulk([first.id, second.id], null);
    const clearBody = await clearResponse.text();
    expect(clearResponse.status, `Bulk clear failed: ${clearBody}`).toBe(200);

    const cleared = await db
      .select({ milestoneId: schema.taskTable.milestoneId })
      .from(schema.taskTable)
      .where(eq(schema.taskTable.projectId, project.id));
    expect(cleared.map((row) => row.milestoneId)).toEqual([null, null]);
  });

  it("clears the milestone when the task moves to another project", async () => {
    const { app, project, columns } = await createFixture();

    const milestone = await createMilestone(app, project.id, {
      name: "Release",
    });

    const task = await insertTask(project.id, {
      title: "Task to move",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      milestoneId: milestone.id,
      number: 1,
    });

    const destination = await createProjectFixture({
      workspaceId: project.workspaceId,
    });

    const moveResponse = await app.request(`/api/task/move/${task.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        destinationProjectId: destination.project.id,
      }),
    });

    const moveBody = await moveResponse.text();

    expect(moveResponse.status, `Move failed: ${moveBody}`).toBe(200);

    const [row] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, task.id));

    expect(row?.projectId).toBe(destination.project.id);
    expect(row?.milestoneId).toBeNull();
  });

  it("returns the workspace roadmap with aggregated dates and only accessible projects", async () => {
    const { app, project, member } = await createFixture();

    await createMilestone(app, project.id, {
      name: "Alpha",
      startDate: "2026-01-10T00:00:00.000Z",
      targetDate: "2026-02-01T00:00:00.000Z",
    });
    await createMilestone(app, project.id, {
      name: "Beta",
      targetDate: "2026-03-15T00:00:00.000Z",
    });

    const roadmapResponse = await app.request(
      `/api/milestone/workspace/${member.workspace.id}/roadmap`,
    );

    const roadmapBody = await roadmapResponse.text();

    expect(roadmapResponse.status, `Roadmap failed: ${roadmapBody}`).toBe(200);

    const roadmap = JSON.parse(roadmapBody);

    const entry = roadmap.find((item) => item.id === project.id);

    expect(entry).toBeDefined();
    expect(new Date(entry.startDate).toISOString()).toBe(
      "2026-01-10T00:00:00.000Z",
    );
    expect(new Date(entry.targetDate).toISOString()).toBe(
      "2026-03-15T00:00:00.000Z",
    );
    expect(entry.milestones).toHaveLength(2);

    const other = await createProjectFixture({
      workspaceId: member.workspace.id,
    });

    await createMilestone(app, other.project.id, {
      name: "Hidden",
      startDate: "2026-04-01T00:00:00.000Z",
    });

    const restricted = await addWorkspaceMember(member.workspace.id, "member");

    await restrictToProjects(member.workspace.id, restricted.id, [project.id]);

    mockAuthenticatedSession(restricted);

    const restrictedResponse = await app.request(
      `/api/milestone/workspace/${member.workspace.id}/roadmap`,
    );

    const restrictedBody = await restrictedResponse.text();

    expect(restrictedResponse.status, `Roadmap failed: ${restrictedBody}`).toBe(
      200,
    );

    const restrictedIds = JSON.parse(restrictedBody).map((item) => item.id);

    expect(restrictedIds).toEqual([project.id]);
  });
});
