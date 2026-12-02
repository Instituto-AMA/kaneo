import {
  and,
  asc,
  count,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  sql,
} from "drizzle-orm";
import db from "../../database";
import {
  cycleSnapshotTable,
  cycleTable,
  cycleTaskOutcomeTable,
  projectCycleSettingsTable,
  projectTable,
  userTable,
} from "../../database/schema";
import { projectAccessCondition } from "../../project-access/project-access-condition";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "../cycle-progress";
import { ensureCycles } from "../ensure-cycles";

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export default async function getWorkspaceInsights(
  workspaceId: string,
  userId: string,
  query: {
    from?: string;
    to?: string;
    lastCycles?: number;
    projectIds?: string;
  },
) {
  const accessibleProjects = await db
    .select({
      id: projectTable.id,
      name: projectTable.name,
      slug: projectTable.slug,
      icon: projectTable.icon,
    })
    .from(projectTable)
    .where(
      and(
        eq(projectTable.workspaceId, workspaceId),
        isNull(projectTable.archivedAt),
        projectAccessCondition(userId, projectTable.id),
      ),
    )
    .orderBy(projectTable.position, projectTable.createdAt, projectTable.id);

  if (accessibleProjects.length === 0) {
    return {
      projects: [],
      cycles: [],
      byProject: [],
      byPerson: [],
    };
  }

  const accessibleMap = new Map(accessibleProjects.map((p) => [p.id, p]));

  const requestedIds = (query.projectIds ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const selectedProjects =
    requestedIds.length > 0
      ? accessibleProjects.filter((p) => requestedIds.includes(p.id))
      : accessibleProjects;

  if (selectedProjects.length === 0) {
    return {
      projects: accessibleProjects,
      cycles: [],
      byProject: [],
      byPerson: [],
    };
  }

  const selectedIds = selectedProjects.map((p) => p.id);

  const enabledSettings = await db
    .select({ projectId: projectCycleSettingsTable.projectId })
    .from(projectCycleSettingsTable)
    .where(
      and(
        inArray(projectCycleSettingsTable.projectId, selectedIds),
        eq(projectCycleSettingsTable.enabled, true),
      ),
    );

  for (const { projectId } of enabledSettings) {
    await ensureCycles(projectId);
  }

  const rawClosedCycles = await db
    .select()
    .from(cycleTable)
    .where(
      and(
        inArray(cycleTable.projectId, selectedIds),
        isNotNull(cycleTable.closedAt),
        eq(cycleTable.isOff, false),
        query.from ? gt(cycleTable.endsOn, query.from) : undefined,
        query.to ? lte(cycleTable.startsOn, query.to) : undefined,
      ),
    )
    .orderBy(
      asc(cycleTable.startsOn),
      asc(cycleTable.number),
      asc(cycleTable.id),
    );

  let filteredCycles = rawClosedCycles;
  if (query.lastCycles && !query.from && !query.to) {
    const byProj = new Map<string, typeof rawClosedCycles>();
    for (const cycle of rawClosedCycles) {
      const list = byProj.get(cycle.projectId) ?? [];
      list.push(cycle);
      byProj.set(cycle.projectId, list);
    }
    const sliced: typeof rawClosedCycles = [];
    for (const list of byProj.values()) {
      sliced.push(...list.slice(-query.lastCycles));
    }
    sliced.sort(
      (a, b) =>
        a.startsOn.localeCompare(b.startsOn) ||
        a.number - b.number ||
        a.id.localeCompare(b.id),
    );
    filteredCycles = sliced;
  }

  if (filteredCycles.length === 0) {
    return {
      projects: accessibleProjects,
      cycles: [],
      byProject: [],
      byPerson: [],
    };
  }

  const cycleIds = filteredCycles.map((c) => c.id);

  const [progressByCycle, earliestSnapshots, personRows] = await Promise.all([
    getCycleProgress(filteredCycles),
    db
      .selectDistinctOn([cycleSnapshotTable.cycleId], {
        cycleId: cycleSnapshotTable.cycleId,
        scopePoints: cycleSnapshotTable.scopePoints,
      })
      .from(cycleSnapshotTable)
      .where(inArray(cycleSnapshotTable.cycleId, cycleIds))
      .orderBy(asc(cycleSnapshotTable.cycleId), asc(cycleSnapshotTable.day)),
    db
      .select({
        assigneeId: cycleTaskOutcomeTable.assigneeId,
        name: userTable.name,
        image: userTable.image,
        completedPoints: sql<number>`coalesce(sum(coalesce(${cycleTaskOutcomeTable.points}, 0)), 0)`,
        completedTasks: count(),
      })
      .from(cycleTaskOutcomeTable)
      .leftJoin(userTable, eq(cycleTaskOutcomeTable.assigneeId, userTable.id))
      .where(
        and(
          inArray(cycleTaskOutcomeTable.cycleId, cycleIds),
          eq(cycleTaskOutcomeTable.outcome, "completed"),
        ),
      )
      .groupBy(
        cycleTaskOutcomeTable.assigneeId,
        userTable.name,
        userTable.image,
      ),
  ]);

  const initialScopeByCycle = new Map(
    earliestSnapshots.map((snap) => [snap.cycleId, snap.scopePoints]),
  );

  const rawPoints = filteredCycles.map((cycle) => {
    const project = accessibleMap.get(cycle.projectId)!;
    const progress = progressByCycle.get(cycle.id) ?? EMPTY_CYCLE_PROGRESS;
    const committedPoints = progress.scopePoints;
    const completedPoints = progress.completedPoints;
    const carriedOverPoints = progress.carriedOverPoints;
    const initialScopePoints =
      initialScopeByCycle.get(cycle.id) ?? committedPoints;
    const scopeDeltaPoints = committedPoints - initialScopePoints;

    return {
      cycleId: cycle.id,
      projectId: cycle.projectId,
      projectName: project.name,
      projectSlug: project.slug,
      projectIcon: project.icon,
      number: cycle.number,
      name: cycle.name,
      startsOn: cycle.startsOn,
      endsOn: cycle.endsOn,
      closedAt: cycle.closedAt,
      committedPoints,
      completedPoints,
      carriedOverPoints,
      initialScopePoints,
      scopeDeltaPoints,
      progress,
    };
  });

  const cycles = rawPoints.map((point, index) => {
    const windowSlice = rawPoints.slice(Math.max(0, index - 2), index + 1);
    const sumCompleted = windowSlice.reduce(
      (acc, item) => acc + item.completedPoints,
      0,
    );
    const { progress: _progress, ...rest } = point;
    return {
      ...rest,
      movingAverageCompleted: round1(sumCompleted / windowSlice.length),
    };
  });

  const byProjectMap = new Map<
    string,
    {
      projectId: string;
      projectName: string;
      projectSlug: string;
      projectIcon: string | null;
      cycleCount: number;
      committedPoints: number;
      completedPoints: number;
      carriedOverPoints: number;
      scopeCount: number;
      completedCount: number;
      carriedOverCount: number;
      initialScopePoints: number;
      totalScopeChangePoints: number;
    }
  >();

  for (const point of rawPoints) {
    const existing = byProjectMap.get(point.projectId) ?? {
      projectId: point.projectId,
      projectName: point.projectName,
      projectSlug: point.projectSlug,
      projectIcon: point.projectIcon,
      cycleCount: 0,
      committedPoints: 0,
      completedPoints: 0,
      carriedOverPoints: 0,
      scopeCount: 0,
      completedCount: 0,
      carriedOverCount: 0,
      initialScopePoints: 0,
      totalScopeChangePoints: 0,
    };
    existing.cycleCount += 1;
    existing.committedPoints += point.committedPoints;
    existing.completedPoints += point.completedPoints;
    existing.carriedOverPoints += point.carriedOverPoints;
    existing.scopeCount += point.progress.scopeCount;
    existing.completedCount += point.progress.completedCount;
    existing.carriedOverCount += point.progress.carriedOverCount;
    existing.initialScopePoints += point.initialScopePoints;
    existing.totalScopeChangePoints += point.scopeDeltaPoints;
    byProjectMap.set(point.projectId, existing);
  }

  const byProject = selectedProjects
    .map((proj) => byProjectMap.get(proj.id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map((row) => {
      const completionRate =
        row.committedPoints > 0
          ? round1((row.completedPoints / row.committedPoints) * 100)
          : row.scopeCount > 0
            ? round1((row.completedCount / row.scopeCount) * 100)
            : 0;

      const carryOverRate =
        row.committedPoints > 0
          ? round1((row.carriedOverPoints / row.committedPoints) * 100)
          : row.scopeCount > 0
            ? round1((row.carriedOverCount / row.scopeCount) * 100)
            : 0;

      const scopeChangeRate =
        row.initialScopePoints > 0
          ? round1((row.totalScopeChangePoints / row.initialScopePoints) * 100)
          : 0;

      return {
        projectId: row.projectId,
        projectName: row.projectName,
        projectSlug: row.projectSlug,
        projectIcon: row.projectIcon,
        cycleCount: row.cycleCount,
        averageVelocity: round1(row.completedPoints / row.cycleCount),
        completionRate,
        carryOverRate,
        totalScopeChangePoints: row.totalScopeChangePoints,
        scopeChangeRate,
      };
    });

  const byPerson = personRows
    .map((row) => ({
      assigneeId: row.assigneeId,
      name: row.name,
      image: row.image,
      completedPoints: Number(row.completedPoints ?? 0),
      completedTasks: Number(row.completedTasks ?? 0),
    }))
    .sort((a, b) => {
      if (a.assigneeId === null && b.assigneeId !== null) return 1;
      if (a.assigneeId !== null && b.assigneeId === null) return -1;
      return (
        b.completedPoints - a.completedPoints ||
        b.completedTasks - a.completedTasks
      );
    });

  return {
    projects: accessibleProjects,
    cycles,
    byProject,
    byPerson,
  };
}
