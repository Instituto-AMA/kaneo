import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { closeCycle } from "../../apps/api/src/cycle/close-cycle";
import { ensureCycles } from "../../apps/api/src/cycle/ensure-cycles";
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

describe("cycles, estimates, and workspace insights API", () => {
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
    return { member, project, columns, app };
  }

  async function updateSettings(
    app: ReturnType<typeof createApp>["app"],
    projectId: string,
    body: {
      enabled?: boolean;
      cadence?: "week" | "two_weeks" | "month";
      startWeekday?: number;
      upcomingCount?: number;
      timeZone?: string;
    },
  ) {
    return app.request(`/api/cycle/project/${projectId}/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  async function insertTask(
    projectId: string,
    values: {
      title: string;
      status: string;
      columnId: string | null;
      number: number;
      estimate?: number | null;
      cycleId?: string | null;
      userId?: string | null;
      priority?: string;
      milestoneId?: string | null;
    },
  ) {
    const [task] = await db
      .insert(schema.taskTable)
      .values({
        projectId,
        title: values.title,
        status: values.status,
        columnId: values.columnId,
        number: values.number,
        position: values.number,
        estimate: values.estimate ?? null,
        cycleId: values.cycleId ?? null,
        userId: values.userId ?? null,
        priority: values.priority ?? "medium",
        milestoneId: values.milestoneId ?? null,
      })
      .returning();

    if (!task) throw new Error("Failed to insert task");
    return task;
  }

  it("enables cycles, creates current and upcoming cycles, reschedules future cycles, and preserves history when paused", async () => {
    const { app, project } = await createFixture();

    const enableRes = await updateSettings(app, project.id, {
      enabled: true,
      cadence: "two_weeks",
      startWeekday: 1,
      upcomingCount: 2,
      timeZone: "America/Sao_Paulo",
    });
    expect(enableRes.status).toBe(200);

    const listRes = await app.request(`/api/cycle/project/${project.id}`);
    expect(listRes.status).toBe(200);
    const listed = await listRes.json();

    expect(listed.settings).toMatchObject({
      enabled: true,
      cadence: "two_weeks",
      startWeekday: 1,
      upcomingCount: 2,
      timeZone: "America/Sao_Paulo",
    });
    expect(listed.cycles).toHaveLength(3);
    expect(listed.cycles.map((c: { number: number }) => c.number)).toEqual([
      1, 2, 3,
    ]);
    expect(listed.cycles.map((c: { status: string }) => c.status)).toEqual([
      "current",
      "upcoming",
      "upcoming",
    ]);

    const currentBefore = listed.cycles[0];
    const upcomingBefore = listed.cycles[1];
    expect(upcomingBefore.startsOn).toBe(currentBefore.endsOn);

    // Switch cadence to 1 week: future cycles reschedule, current cycle keeps its id and number
    const cadenceRes = await updateSettings(app, project.id, {
      cadence: "week",
    });
    expect(cadenceRes.status).toBe(200);

    const afterCadence = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(afterCadence.cycles[0].id).toBe(currentBefore.id);
    expect(afterCadence.cycles[1].id).toBe(upcomingBefore.id);
    expect(afterCadence.cycles[1].endsOn < upcomingBefore.endsOn).toBe(true);

    // Rename cycle 1 and pause automatic cycles: history remains intact
    const renameRes = await app.request(`/api/cycle/${currentBefore.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Sprint Foundation",
        description: "Core cycle primitives",
      }),
    });
    expect(renameRes.status).toBe(200);

    const pauseRes = await updateSettings(app, project.id, { enabled: false });
    expect(pauseRes.status).toBe(200);

    const afterPause = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(afterPause.settings.enabled).toBe(false);
    expect(afterPause.cycles).toHaveLength(3);
    expect(afterPause.cycles[0]).toMatchObject({
      name: "Sprint Foundation",
      description: "Core cycle primitives",
    });
  });

  it("enforces role permissions and workspace/project boundaries", async () => {
    const { app, project, columns, member } = await createFixture("admin");

    await updateSettings(app, project.id, {
      enabled: true,
      cadence: "two_weeks",
    });
    const { cycles } = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    const currentCycle = cycles[0];

    const task = await insertTask(project.id, {
      title: "Scoped task",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 1,
    });

    // Viewer: can read cycles and report, cannot change settings or task cycle/estimate
    const viewerUser = await addWorkspaceMember(member.workspace.id, "viewer");
    mockAuthenticatedSession(viewerUser);

    expect((await app.request(`/api/cycle/project/${project.id}`)).status).toBe(
      200,
    );
    expect(
      (await app.request(`/api/cycle/${currentCycle.id}/report`)).status,
    ).toBe(200);
    expect(
      (await updateSettings(app, project.id, { cadence: "week" })).status,
    ).toBe(403);
    expect(
      (
        await app.request(`/api/cycle/${currentCycle.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Nope" }),
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request(`/api/task/estimate/${task.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estimate: 5 }),
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request(`/api/task/cycle/${task.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cycleId: currentCycle.id }),
        })
      ).status,
    ).toBe(403);

    // Member: can update task estimate & cycle, cannot update project cycle settings
    const editorMember = await addWorkspaceMember(
      member.workspace.id,
      "member",
    );
    mockAuthenticatedSession(editorMember);

    expect(
      (await updateSettings(app, project.id, { cadence: "month" })).status,
    ).toBe(403);
    expect(
      (
        await app.request(`/api/task/estimate/${task.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estimate: 8 }),
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await app.request(`/api/task/cycle/${task.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cycleId: currentCycle.id }),
        })
      ).status,
    ).toBe(200);

    // Outsider in another workspace: denied everywhere (404 on resource lookups to avoid ID enumeration, 403/404 on workspace)
    const outsider = await createWorkspaceMember({ role: "owner" });
    mockAuthenticatedSession(outsider.user);

    expect([403, 404]).toContain(
      (await app.request(`/api/cycle/project/${project.id}`)).status,
    );
    expect([403, 404]).toContain(
      (await app.request(`/api/cycle/${currentCycle.id}/report`)).status,
    );
    expect([403, 404]).toContain(
      (
        await app.request(
          `/api/cycle/workspace/${member.workspace.id}/insights`,
        )
      ).status,
    );
    expect([403, 404]).toContain(
      (
        await app.request(`/api/task/cycle/${task.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cycleId: null }),
        })
      ).status,
    );
  });

  it("validates estimate bounds (0..100 vs null), rejects closed or foreign cycles, and handles task move/duplicate", async () => {
    const { app, project, columns } = await createFixture();

    await updateSettings(app, project.id, {
      enabled: true,
      cadence: "week",
    });
    const { cycles } = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    const cycle1 = cycles[0];

    const other = await createProjectFixture({
      workspaceId: project.workspaceId,
    });
    await updateSettings(app, other.project.id, {
      enabled: true,
      cadence: "week",
    });
    const otherCycles = (
      await (await app.request(`/api/cycle/project/${other.project.id}`)).json()
    ).cycles;

    const createTaskRes = await app.request(`/api/task/${project.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Validate me",
        description: "",
        priority: "medium",
        status: columns.todo.slug,
      }),
    });
    expect(createTaskRes.status).toBe(200);
    const task = await createTaskRes.json();

    // Reject < 0, > 100, and non-integers
    for (const invalid of [-1, 101, 2.5]) {
      const res = await app.request(`/api/task/estimate/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimate: invalid }),
      });
      expect(res.status).toBe(400);
    }

    // 0 points is valid and distinct from null (unestimated)
    const zeroRes = await app.request(`/api/task/estimate/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estimate: 0 }),
    });
    expect(zeroRes.status).toBe(200);
    expect((await zeroRes.json()).estimate).toBe(0);

    // Assign to cycle1: unestimatedCount must be 0 because estimate is 0 (not null)
    const assignRes = await app.request(`/api/task/cycle/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cycleId: cycle1.id }),
    });
    expect(assignRes.status).toBe(200);

    const reportWithZero = await (
      await app.request(`/api/cycle/${cycle1.id}/report`)
    ).json();
    expect(reportWithZero.cycle.progress.unestimatedCount).toBe(0);
    expect(reportWithZero.cycle.progress.scopeCount).toBe(1);

    // Clear estimate back to null -> unestimatedCount becomes 1
    const clearEstRes = await app.request(`/api/task/estimate/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estimate: null }),
    });
    expect(clearEstRes.status).toBe(200);
    expect((await clearEstRes.json()).estimate).toBeNull();

    const reportWithNull = await (
      await app.request(`/api/cycle/${cycle1.id}/report`)
    ).json();
    expect(reportWithNull.cycle.progress.unestimatedCount).toBe(1);

    // Foreign project's cycle is rejected with 400
    const foreignRes = await app.request(`/api/task/cycle/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cycleId: otherCycles[0].id }),
    });
    expect(foreignRes.status).toBe(400);

    // Set estimate to 13, duplicate while cycle1 is open -> copy keeps estimate & cycleId
    await app.request(`/api/task/estimate/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estimate: 13 }),
    });
    const dupOpenRes = await app.request(`/api/task/duplicate/${task.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Copy open" }),
    });
    expect(dupOpenRes.status).toBe(200);
    const dupOpen = await dupOpenRes.json();
    expect(dupOpen.estimate).toBe(13);
    expect(dupOpen.cycleId).toBe(cycle1.id);

    // Move copy to another project -> cycleId is cleared
    const moveRes = await app.request(`/api/task/move/${dupOpen.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destinationProjectId: other.project.id }),
    });
    expect(moveRes.status).toBe(200);
    const [movedRow] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, dupOpen.id));
    expect(movedRow?.cycleId).toBeNull();
    expect(movedRow?.estimate).toBe(13);

    // Close cycle1 and verify assigning to a closed cycle returns 400
    await closeCycle(cycle1.id);
    const closedAssignRes = await app.request(
      `/api/task/cycle/${movedRow?.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cycleId: cycle1.id }),
      },
    );
    expect(closedAssignRes.status).toBe(400);
  });

  it("closes an expired cycle idempotently, carries open non-canceled tasks to the next cycle, and freezes closed outcomes", async () => {
    const { app, project, columns, member } = await createFixture();

    const [canceledColumn] = await db
      .insert(schema.columnTable)
      .values({
        projectId: project.id,
        name: "Canceled",
        slug: "canceled",
        position: 99,
        isFinal: true,
      })
      .returning();

    // Seed settings and two sequential cycles where Cycle 1 has already ended
    await db.insert(schema.projectCycleSettingsTable).values({
      projectId: project.id,
      enabled: true,
      cadence: "two_weeks",
      startWeekday: 1,
      upcomingCount: 2,
      timeZone: "UTC",
    });

    const [cycle1, cycle2] = await db
      .insert(schema.cycleTable)
      .values([
        {
          projectId: project.id,
          number: 1,
          name: "Cycle Alpha",
          startsOn: "2026-01-05",
          endsOn: "2026-01-19",
        },
        {
          projectId: project.id,
          number: 2,
          startsOn: "2026-01-19",
          endsOn: "2026-02-02",
        },
      ])
      .returning();

    if (!cycle1 || !cycle2 || !canceledColumn) {
      throw new Error("Fixture insert failed");
    }

    // Initial day snapshot on Cycle 1 to test scopeChangeRate later
    await db.insert(schema.cycleSnapshotTable).values({
      cycleId: cycle1.id,
      day: "2026-01-05",
      scopeCount: 2,
      scopePoints: 16,
      startedCount: 0,
      startedPoints: 0,
      completedCount: 0,
      completedPoints: 0,
      canceledCount: 0,
      canceledPoints: 0,
      unestimatedCount: 0,
    });

    const completedTask = await insertTask(project.id, {
      title: "Shipped feature",
      status: columns.done.slug,
      columnId: columns.done.id,
      number: 1,
      estimate: 8,
      cycleId: cycle1.id,
      userId: member.user.id,
      priority: "high",
    });

    const canceledTask = await insertTask(project.id, {
      title: "Dropped idea",
      status: canceledColumn.slug,
      columnId: canceledColumn.id,
      number: 2,
      estimate: 5,
      cycleId: cycle1.id,
      priority: "low",
    });

    const openTask = await insertTask(project.id, {
      title: "Still in progress",
      status: columns.inProgress.slug,
      columnId: columns.inProgress.id,
      number: 3,
      estimate: 13,
      cycleId: cycle1.id,
      userId: member.user.id,
      priority: "urgent",
    });

    const unestimatedOpen = await insertTask(project.id, {
      title: "Unestimated carry",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 4,
      estimate: null,
      cycleId: cycle1.id,
    });

    // Run ensureCycles on 2026-01-20 (past Cycle 1's endsOn = 2026-01-19)
    const firstRun = await ensureCycles(
      project.id,
      undefined,
      new Date("2026-01-20T12:00:00Z"),
    );
    expect(firstRun.closedCount).toBe(1);
    expect(firstRun.createdCount).toBe(2); // Upcoming cycles #3 and #4 queued

    // Second run is a no-op (idempotent)
    const secondRun = await ensureCycles(
      project.id,
      undefined,
      new Date("2026-01-20T12:05:00Z"),
    );
    expect(secondRun.closedCount).toBe(0);
    expect(secondRun.createdCount).toBe(0);

    // Direct closeCycle on an already closed cycle is also a no-op
    const closeAgain = await closeCycle(cycle1.id);
    expect(closeAgain.closed).toBe(false);

    // Verify task cycle assignments after rollover
    const rows = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.projectId, project.id))
      .orderBy(asc(schema.taskTable.number));

    expect(rows.find((r) => r.id === completedTask.id)?.cycleId).toBe(
      cycle1.id,
    );
    expect(rows.find((r) => r.id === canceledTask.id)?.cycleId).toBe(cycle1.id);
    expect(rows.find((r) => r.id === openTask.id)?.cycleId).toBe(cycle2.id);
    expect(rows.find((r) => r.id === unestimatedOpen.id)?.cycleId).toBe(
      cycle2.id,
    );

    // Mutate the carried-over task in Cycle 2 (complete it & change estimate to 21)
    await db
      .update(schema.taskTable)
      .set({
        status: columns.done.slug,
        columnId: columns.done.id,
        estimate: 21,
      })
      .where(eq(schema.taskTable.id, openTask.id));

    // Cycle 1's report MUST remain frozen at close-time outcomes!
    const reportRes = await app.request(`/api/cycle/${cycle1.id}/report`);
    expect(reportRes.status).toBe(200);
    const report = await reportRes.json();

    expect(report.cycle.status).toBe("closed");
    expect(report.cycle.progress).toEqual({
      scopeCount: 3, // completedTask + openTask + unestimatedOpen (canceled excluded)
      scopePoints: 21, // 8 + 13 + 0
      startedCount: 0,
      startedPoints: 0,
      completedCount: 1,
      completedPoints: 8,
      canceledCount: 1,
      canceledPoints: 5,
      carriedOverCount: 2,
      carriedOverPoints: 13,
      unestimatedCount: 1,
    });
    expect(report.outcomes).toHaveLength(4);
  });

  it("supports bulk updateCycle and updateEstimate operations", async () => {
    const { app, project, columns } = await createFixture();

    await updateSettings(app, project.id, {
      enabled: true,
      cadence: "two_weeks",
    });
    const { cycles } = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    const cycle1 = cycles[0];

    const t1 = await insertTask(project.id, {
      title: "Bulk A",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 1,
    });
    const t2 = await insertTask(project.id, {
      title: "Bulk B",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 2,
    });

    const estRes = await app.request("/api/task/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskIds: [t1.id, t2.id],
        operation: "updateEstimate",
        value: "5",
      }),
    });
    expect(estRes.status).toBe(200);

    const cycRes = await app.request("/api/task/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskIds: [t1.id, t2.id],
        operation: "updateCycle",
        value: cycle1.id,
      }),
    });
    expect(cycRes.status).toBe(200);

    const updated = await db
      .select({
        estimate: schema.taskTable.estimate,
        cycleId: schema.taskTable.cycleId,
      })
      .from(schema.taskTable)
      .where(eq(schema.taskTable.projectId, project.id));

    expect(updated).toEqual([
      { estimate: 5, cycleId: cycle1.id },
      { estimate: 5, cycleId: cycle1.id },
    ]);

    // Clear both via bulk
    expect(
      (
        await app.request("/api/task/bulk", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taskIds: [t1.id, t2.id],
            operation: "updateCycle",
            value: null,
          }),
        })
      ).status,
    ).toBe(200);

    expect(
      (
        await app.request("/api/task/bulk", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taskIds: [t1.id, t2.id],
            operation: "updateEstimate",
            value: null,
          }),
        })
      ).status,
    ).toBe(200);
  });

  it("computes workspace insights across closed cycles and excludes inaccessible restricted projects", async () => {
    const {
      app,
      project: projectA,
      columns: colsA,
      member,
    } = await createFixture();
    const { project: projectB, columns: colsB } = await createProjectFixture({
      workspaceId: member.workspace.id,
    });

    const teammate = await addWorkspaceMember(member.workspace.id, "member");

    // Seed two closed cycles in projectA and one closed cycle in projectB
    const [cycA1] = await db
      .insert(schema.cycleTable)
      .values({
        projectId: projectA.id,
        number: 1,
        startsOn: "2026-01-05",
        endsOn: "2026-01-19",
      })
      .returning();
    const tA1Done = await insertTask(projectA.id, {
      title: "A1 done",
      status: colsA.done.slug,
      columnId: colsA.done.id,
      number: 1,
      estimate: 10,
      cycleId: cycA1?.id,
      userId: member.user.id,
    });
    const tA1Carry = await insertTask(projectA.id, {
      title: "A1 carry",
      status: colsA.todo.slug,
      columnId: colsA.todo.id,
      number: 2,
      estimate: 5,
      cycleId: cycA1?.id,
      userId: teammate.id,
    });
    await db.insert(schema.cycleSnapshotTable).values({
      cycleId: cycA1!.id,
      day: "2026-01-05",
      scopeCount: 1,
      scopePoints: 10,
      startedCount: 0,
      startedPoints: 0,
      completedCount: 0,
      completedPoints: 0,
      canceledCount: 0,
      canceledPoints: 0,
      unestimatedCount: 0,
    });

    const [cycA2] = await db
      .insert(schema.cycleTable)
      .values({
        projectId: projectA.id,
        number: 2,
        startsOn: "2026-01-19",
        endsOn: "2026-02-02",
      })
      .returning();

    await closeCycle(cycA1!.id, new Date("2026-01-19T08:00:00Z"));
    expect(tA1Done.id).toBeDefined();

    // Complete carried task + a new 15pt task in Cycle A2, then close A2
    await db
      .update(schema.taskTable)
      .set({
        status: colsA.done.slug,
        columnId: colsA.done.id,
      })
      .where(eq(schema.taskTable.id, tA1Carry.id));
    await insertTask(projectA.id, {
      title: "A2 done",
      status: colsA.done.slug,
      columnId: colsA.done.id,
      number: 3,
      estimate: 15,
      cycleId: cycA2?.id,
      userId: member.user.id,
    });
    await closeCycle(cycA2!.id, new Date("2026-02-02T08:00:00Z"));

    // Secret project B has a closed cycle with 34 points completed
    const [cycB1] = await db
      .insert(schema.cycleTable)
      .values({
        projectId: projectB.id,
        number: 1,
        startsOn: "2026-01-05",
        endsOn: "2026-01-19",
      })
      .returning();
    await insertTask(projectB.id, {
      title: "Secret B1 done",
      status: colsB.done.slug,
      columnId: colsB.done.id,
      number: 1,
      estimate: 34,
      cycleId: cycB1?.id,
      userId: member.user.id,
    });
    await closeCycle(cycB1!.id, new Date("2026-01-19T08:00:00Z"));

    // Admin sees both projectA and projectB in workspace insights
    const adminInsightsRes = await app.request(
      `/api/cycle/workspace/${member.workspace.id}/insights`,
    );
    expect(adminInsightsRes.status).toBe(200);
    const adminInsights = await adminInsightsRes.json();
    expect(adminInsights.byProject).toHaveLength(2);
    expect(adminInsights.cycles).toHaveLength(3);
    const rowA = adminInsights.byProject.find(
      (p: { projectId: string }) => p.projectId === projectA.id,
    );
    expect(rowA).toMatchObject({
      cycleCount: 2,
      averageVelocity: 15, // (10 + 20) / 2
      completionRate: 85.7, // 30 / 35
      carryOverRate: 14.3, // 5 / 35
      totalScopeChangePoints: 5, // cycle A1 grew from 10 to 15
    });

    // Restrict teammate to ONLY projectA -> projectB MUST NOT appear in insights or cycles!
    await restrictToProjects(member.workspace.id, teammate.id, [projectA.id]);
    mockAuthenticatedSession(teammate);

    const restrictedRes = await app.request(
      `/api/cycle/workspace/${member.workspace.id}/insights`,
    );
    expect(restrictedRes.status).toBe(200);
    const restrictedInsights = await restrictedRes.json();

    expect(
      restrictedInsights.byProject.map(
        (p: { projectId: string }) => p.projectId,
      ),
    ).toEqual([projectA.id]);
    expect(
      restrictedInsights.cycles.every(
        (entry: { projectId: string }) => entry.projectId === projectA.id,
      ),
    ).toBe(true);
    expect(restrictedInsights.byPerson).toEqual([
      expect.objectContaining({
        assigneeId: member.user.id,
        completedPoints: 25,
        completedTasks: 2,
      }),
      expect.objectContaining({
        assigneeId: teammate.id,
        completedPoints: 5,
        completedTasks: 1,
      }),
    ]);

    // Direct access to projectB's cycle report by restricted teammate is denied
    expect([403, 404]).toContain(
      (await app.request(`/api/cycle/${cycB1!.id}/report`)).status,
    );
  });

  it("edits cycle dates manually with cascading rescheduling and skips off/recess cycles automatically", async () => {
    const { app, project, columns, member } = await createFixture();

    await updateSettings(app, project.id, {
      enabled: true,
      cadence: "two_weeks",
      startWeekday: 1,
      upcomingCount: 2,
      timeZone: "UTC",
    });

    const initial = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(initial.cycles).toHaveLength(3);
    const [c1, c2, c3] = initial.cycles;

    // Extend c1 by 3 days manually -> c2 and c3 automatically cascade +3 days!
    const addDaysIso = (iso: string, delta: number) => {
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(Date.UTC(y!, m! - 1, d! + delta))
        .toISOString()
        .slice(0, 10);
    };
    const stretchedEnd = addDaysIso(c1.endsOn, 3);

    const editRes = await app.request(`/api/cycle/${c1.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endsOn: stretchedEnd }),
    });
    expect(editRes.status).toBe(200);
    const editedC1 = await editRes.json();
    expect(editedC1.isManual).toBe(true);
    expect(editedC1.endsOn).toBe(stretchedEnd);

    const afterStretch = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(afterStretch.cycles[1]).toMatchObject({
      id: c2.id,
      startsOn: stretchedEnd,
      endsOn: addDaysIso(stretchedEnd, 14),
    });
    expect(afterStretch.cycles[2]).toMatchObject({
      id: c3.id,
      startsOn: addDaysIso(stretchedEnd, 14),
      endsOn: addDaysIso(stretchedEnd, 28),
    });

    // Reject overlapping c2 start before c1.endsOn with 400
    const overlapRes = await app.request(`/api/cycle/${c2.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startsOn: addDaysIso(stretchedEnd, -2) }),
    });
    expect(overlapRes.status).toBe(400);

    // Resetting manual dates on the active cycle restores automatic cadence and cascades followers back
    const resetRes = await app.request(`/api/cycle/${c1.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetDates: true }),
    });
    expect(resetRes.status).toBe(200);
    expect(await resetRes.json()).toMatchObject({
      id: c1.id,
      isManual: false,
      startsOn: c1.startsOn,
      endsOn: c1.endsOn,
    });
    const afterReset = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(afterReset.cycles[1]).toMatchObject({
      id: c2.id,
      startsOn: c2.startsOn,
      endsOn: c2.endsOn,
    });
    expect(afterReset.cycles[2]).toMatchObject({
      id: c3.id,
      startsOn: c3.startsOn,
      endsOn: c3.endsOn,
    });

    // Put an open task in c2, then mark c2 as off (team recess):
    // 1. Open task jumps automatically to c3!
    // 2. An extra active cycle (#4) is queued so upcomingCount=2 active cycles remain!
    const plannedTask = await insertTask(project.id, {
      title: "Planned before recess",
      status: columns.todo.slug,
      columnId: columns.todo.id,
      number: 1,
      estimate: 8,
      cycleId: c2.id,
      userId: member.user.id,
    });
    const carryFromC1 = await insertTask(project.id, {
      title: "Active in c1",
      status: columns.inProgress.slug,
      columnId: columns.inProgress.id,
      number: 2,
      estimate: 5,
      cycleId: c1.id,
      userId: member.user.id,
    });
    await insertTask(project.id, {
      title: "Finished in c1",
      status: columns.done.slug,
      columnId: columns.done.id,
      number: 3,
      estimate: 13,
      cycleId: c1.id,
      userId: member.user.id,
    });

    const markOffRes = await app.request(`/api/cycle/${c2.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Holiday Recess", isOff: true }),
    });
    expect(markOffRes.status).toBe(200);
    expect((await markOffRes.json()).isOff).toBe(true);

    const afterOff = await (
      await app.request(`/api/cycle/project/${project.id}`)
    ).json();
    expect(afterOff.cycles).toHaveLength(4); // c1 (active), c2 (off), c3 (active), c4 (active)

    const [movedPlanned] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, plannedTask.id));
    expect(movedPlanned?.cycleId).toBe(c3.id);

    // Assigning any task to an off cycle is rejected with 400
    const assignToOffRes = await app.request(
      `/api/task/cycle/${plannedTask.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cycleId: c2.id }),
      },
    );
    expect(assignToOffRes.status).toBe(400);

    // Close c1 -> open task in c1 MUST skip c2 (off) and land in c3!
    const closeC1 = await closeCycle(c1.id);
    expect(closeC1.closed).toBe(true);
    expect(closeC1.nextCycleId).toBe(c3.id);

    const [movedCarry] = await db
      .select()
      .from(schema.taskTable)
      .where(eq(schema.taskTable.id, carryFromC1.id));
    expect(movedCarry?.cycleId).toBe(c3.id);

    // Close the off cycle c2 as well -> workspace insights MUST exclude c2 so averageVelocity stays 13 (not 6.5)!
    await closeCycle(c2.id);
    const insightsRes = await app.request(
      `/api/cycle/workspace/${member.workspace.id}/insights`,
    );
    expect(insightsRes.status).toBe(200);
    const insights = await insightsRes.json();
    expect(insights.cycles).toHaveLength(1);
    expect(insights.cycles[0].cycleId).toBe(c1.id);
    expect(insights.byProject[0]).toMatchObject({
      cycleCount: 1,
      averageVelocity: 13,
    });
  });
});
