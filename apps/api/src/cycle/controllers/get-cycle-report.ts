import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  columnTable,
  cycleSnapshotTable,
  cycleTable,
  cycleTaskOutcomeTable,
  labelTable,
  milestoneTable,
  projectCycleSettingsTable,
  taskTable,
  userTable,
} from "../../database/schema";
import { addDays, todayIn } from "../cycle-calendar";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "../cycle-progress";
import { ensureCycles } from "../ensure-cycles";
import { isCanceled, isCompleted } from "../task-outcome-sql";
import { classifyCycleStatus, defaultCycleSettings } from "./cycle-settings";

type BreakdownAccumulator = {
  key: string;
  label: string;
  color: string | null;
  image: string | null;
  scopePoints: number;
  scopeCount: number;
  completedPoints: number;
  completedCount: number;
};

const PRIORITY_ORDER = [
  "urgent",
  "high",
  "medium",
  "low",
  "no-priority",
] as const;

function buildCalendarDays(startsOn: string, endsOn: string): string[] {
  const days: string[] = [];
  let cursor = startsOn;
  let guard = 0;
  while (cursor < endsOn && guard < 400) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return days;
}

function accumulateBreakdown(
  items: {
    taskId: string;
    points: number | null;
    completed: boolean;
    assigneeId: string | null;
    assigneeName: string | null;
    assigneeImage: string | null;
    priority: string;
    milestoneId: string | null;
    milestoneName: string | null;
  }[],
  labelsByTaskId: Map<string, { name: string; color: string }[]>,
) {
  const assignees = new Map<string, BreakdownAccumulator>();
  const priorities = new Map<string, BreakdownAccumulator>();
  const milestones = new Map<string, BreakdownAccumulator>();
  const labels = new Map<string, BreakdownAccumulator>();

  const bump = (
    map: Map<string, BreakdownAccumulator>,
    meta: {
      key: string;
      label: string;
      color?: string | null;
      image?: string | null;
    },
    points: number,
    completed: boolean,
  ) => {
    const current = map.get(meta.key) ?? {
      key: meta.key,
      label: meta.label,
      color: meta.color ?? null,
      image: meta.image ?? null,
      scopePoints: 0,
      scopeCount: 0,
      completedPoints: 0,
      completedCount: 0,
    };
    current.scopeCount += 1;
    current.scopePoints += points;
    if (completed) {
      current.completedCount += 1;
      current.completedPoints += points;
    }
    map.set(meta.key, current);
  };

  for (const item of items) {
    const pts = item.points ?? 0;

    const assigneeKey = item.assigneeId ?? "__unassigned__";
    bump(
      assignees,
      {
        key: assigneeKey,
        label: item.assigneeName ?? "",
        image: item.assigneeImage ?? null,
      },
      pts,
      item.completed,
    );

    const priorityKey = item.priority || "no-priority";
    bump(
      priorities,
      { key: priorityKey, label: priorityKey },
      pts,
      item.completed,
    );

    const milestoneKey = item.milestoneId ?? "__none__";
    bump(
      milestones,
      { key: milestoneKey, label: item.milestoneName ?? "" },
      pts,
      item.completed,
    );

    const taskLabels = labelsByTaskId.get(item.taskId) ?? [];
    if (taskLabels.length === 0) {
      bump(labels, { key: "__unlabeled__", label: "" }, pts, item.completed);
    } else {
      for (const lbl of taskLabels) {
        bump(
          labels,
          { key: lbl.name, label: lbl.name, color: lbl.color },
          pts,
          item.completed,
        );
      }
    }
  }

  const sortByScope = (a: BreakdownAccumulator, b: BreakdownAccumulator) => {
    if (a.key.startsWith("__") && !b.key.startsWith("__")) return 1;
    if (!a.key.startsWith("__") && b.key.startsWith("__")) return -1;
    return b.scopePoints - a.scopePoints || b.scopeCount - a.scopeCount;
  };

  const priorityRank = (key: string) => {
    const idx = PRIORITY_ORDER.indexOf(key as (typeof PRIORITY_ORDER)[number]);
    return idx === -1 ? PRIORITY_ORDER.length : idx;
  };

  return {
    assignees: Array.from(assignees.values()).sort(sortByScope),
    priorities: Array.from(priorities.values()).sort(
      (a, b) => priorityRank(a.key) - priorityRank(b.key),
    ),
    milestones: Array.from(milestones.values()).sort(sortByScope),
    labels: Array.from(labels.values()).sort(sortByScope),
  };
}

export default async function getCycleReport(id: string) {
  const [initialCycle] = await db
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.id, id))
    .limit(1);

  if (!initialCycle) {
    throw new HTTPException(404, { message: "Cycle not found" });
  }

  if (initialCycle.closedAt === null) {
    await ensureCycles(initialCycle.projectId);
  }

  const [cycle] = await db
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.id, id))
    .limit(1);

  if (!cycle) {
    throw new HTTPException(404, { message: "Cycle not found" });
  }

  const [settingsRow] = await db
    .select()
    .from(projectCycleSettingsTable)
    .where(eq(projectCycleSettingsTable.projectId, cycle.projectId))
    .limit(1);

  const settings = settingsRow ?? defaultCycleSettings(cycle.projectId);
  const today = todayIn(settings.timeZone);
  const progressMap = await getCycleProgress([cycle]);
  const progress = progressMap.get(cycle.id) ?? EMPTY_CYCLE_PROGRESS;
  const status = classifyCycleStatus(cycle, today);

  const days = buildCalendarDays(cycle.startsOn, cycle.endsOn);
  const snapshots = await db
    .select()
    .from(cycleSnapshotTable)
    .where(eq(cycleSnapshotTable.cycleId, cycle.id))
    .orderBy(asc(cycleSnapshotTable.day));

  const snapshotByDay = new Map(snapshots.map((snap) => [snap.day, snap]));
  const firstSnapshot = snapshots[0];
  const initialScopePoints = firstSnapshot
    ? firstSnapshot.scopePoints
    : progress.scopePoints;

  const series: {
    day: string;
    scopePoints: number;
    scopeCount: number;
    startedPoints: number;
    completedPoints: number;
    completedCount: number;
    unestimatedCount: number;
  }[] = [];

  if (cycle.closedAt !== null) {
    let lastKnown = firstSnapshot
      ? {
          scopePoints: firstSnapshot.scopePoints,
          scopeCount: firstSnapshot.scopeCount,
          startedPoints: firstSnapshot.startedPoints,
          completedPoints: firstSnapshot.completedPoints,
          completedCount: firstSnapshot.completedCount,
          unestimatedCount: firstSnapshot.unestimatedCount,
        }
      : {
          scopePoints: progress.scopePoints,
          scopeCount: progress.scopeCount,
          startedPoints: 0,
          completedPoints: progress.completedPoints,
          completedCount: progress.completedCount,
          unestimatedCount: progress.unestimatedCount,
        };

    for (let i = 0; i < days.length; i += 1) {
      const day = days[i]!;
      const snap = snapshotByDay.get(day);
      if (snap) {
        lastKnown = {
          scopePoints: snap.scopePoints,
          scopeCount: snap.scopeCount,
          startedPoints: snap.startedPoints,
          completedPoints: snap.completedPoints,
          completedCount: snap.completedCount,
          unestimatedCount: snap.unestimatedCount,
        };
      }
      if (i === days.length - 1) {
        series.push({
          day,
          scopePoints: progress.scopePoints,
          scopeCount: progress.scopeCount,
          startedPoints: 0,
          completedPoints: progress.completedPoints,
          completedCount: progress.completedCount,
          unestimatedCount: progress.unestimatedCount,
        });
      } else {
        series.push({ day, ...lastKnown });
      }
    }
  } else if (today >= cycle.startsOn) {
    const livePoint = {
      scopePoints: progress.scopePoints,
      scopeCount: progress.scopeCount,
      startedPoints: progress.startedPoints,
      completedPoints: progress.completedPoints,
      completedCount: progress.completedCount,
      unestimatedCount: progress.unestimatedCount,
    };

    let lastKnown = firstSnapshot
      ? {
          scopePoints: firstSnapshot.scopePoints,
          scopeCount: firstSnapshot.scopeCount,
          startedPoints: firstSnapshot.startedPoints,
          completedPoints: firstSnapshot.completedPoints,
          completedCount: firstSnapshot.completedCount,
          unestimatedCount: firstSnapshot.unestimatedCount,
        }
      : livePoint;

    const cutoffDay =
      today < (days[days.length - 1] ?? cycle.startsOn)
        ? today
        : (days[days.length - 1] ?? cycle.startsOn);

    for (const day of days) {
      if (day > cutoffDay) break;
      if (day === cutoffDay) {
        // The latest point on an active cycle is always computed live.
        series.push({ day, ...livePoint });
        break;
      }
      const snap = snapshotByDay.get(day);
      if (snap) {
        lastKnown = {
          scopePoints: snap.scopePoints,
          scopeCount: snap.scopeCount,
          startedPoints: snap.startedPoints,
          completedPoints: snap.completedPoints,
          completedCount: snap.completedCount,
          unestimatedCount: snap.unestimatedCount,
        };
      }
      series.push({ day, ...lastKnown });
    }
  }

  if (cycle.closedAt !== null) {
    const targetCycle = alias(cycleTable, "carried_to_cycle");
    const outcomeRows = await db
      .select({
        taskId: cycleTaskOutcomeTable.taskId,
        number: taskTable.number,
        title: taskTable.title,
        status: taskTable.status,
        priority: cycleTaskOutcomeTable.priority,
        points: cycleTaskOutcomeTable.points,
        assigneeId: cycleTaskOutcomeTable.assigneeId,
        assigneeName: userTable.name,
        assigneeImage: userTable.image,
        milestoneId: cycleTaskOutcomeTable.milestoneId,
        milestoneName: milestoneTable.name,
        outcome: cycleTaskOutcomeTable.outcome,
        carriedToCycleId: cycleTaskOutcomeTable.carriedToCycleId,
        carriedToCycleNumber: targetCycle.number,
      })
      .from(cycleTaskOutcomeTable)
      .innerJoin(taskTable, eq(cycleTaskOutcomeTable.taskId, taskTable.id))
      .leftJoin(userTable, eq(cycleTaskOutcomeTable.assigneeId, userTable.id))
      .leftJoin(
        milestoneTable,
        eq(cycleTaskOutcomeTable.milestoneId, milestoneTable.id),
      )
      .leftJoin(
        targetCycle,
        eq(cycleTaskOutcomeTable.carriedToCycleId, targetCycle.id),
      )
      .where(eq(cycleTaskOutcomeTable.cycleId, cycle.id))
      .orderBy(asc(taskTable.number), asc(taskTable.id));

    const scopeTaskIds = outcomeRows
      .filter((row) => row.outcome !== "canceled")
      .map((row) => row.taskId);

    const labelsByTaskId = new Map<string, { name: string; color: string }[]>();
    if (scopeTaskIds.length > 0) {
      const labelRows = await db
        .select({
          taskId: labelTable.taskId,
          name: labelTable.name,
          color: labelTable.color,
        })
        .from(labelTable)
        .where(
          and(
            inArray(labelTable.taskId, scopeTaskIds),
            isNull(labelTable.deletionStartedAt),
          ),
        );
      for (const lbl of labelRows) {
        if (!lbl.taskId) continue;
        const list = labelsByTaskId.get(lbl.taskId) ?? [];
        list.push({ name: lbl.name, color: lbl.color });
        labelsByTaskId.set(lbl.taskId, list);
      }
    }

    const breakdown = accumulateBreakdown(
      outcomeRows
        .filter((row) => row.outcome !== "canceled")
        .map((row) => ({
          taskId: row.taskId,
          points: row.points,
          completed: row.outcome === "completed",
          assigneeId: row.assigneeId,
          assigneeName: row.assigneeName,
          assigneeImage: row.assigneeImage,
          priority: row.priority,
          milestoneId: row.milestoneId,
          milestoneName: row.milestoneName,
        })),
      labelsByTaskId,
    );

    const outcomes = outcomeRows.map(
      ({ milestoneName: _milestoneName, ...rest }) => rest,
    );

    return {
      cycle: { ...cycle, status, progress },
      today,
      initialScopePoints,
      days,
      series,
      breakdown,
      carriedOverTasks: outcomes.filter(
        (item) => item.outcome === "carried_over",
      ),
      outcomes,
    };
  }

  const liveRows = await db
    .select({
      taskId: taskTable.id,
      points: taskTable.estimate,
      canceled: isCanceled,
      completed: isCompleted,
      assigneeId: taskTable.userId,
      assigneeName: userTable.name,
      assigneeImage: userTable.image,
      priority: taskTable.priority,
      milestoneId: taskTable.milestoneId,
      milestoneName: milestoneTable.name,
    })
    .from(taskTable)
    .leftJoin(columnTable, eq(taskTable.columnId, columnTable.id))
    .leftJoin(userTable, eq(taskTable.userId, userTable.id))
    .leftJoin(milestoneTable, eq(taskTable.milestoneId, milestoneTable.id))
    .where(eq(taskTable.cycleId, cycle.id));

  const scopeRows = liveRows.filter((row) => !row.canceled);
  const scopeTaskIds = scopeRows.map((row) => row.taskId);

  const labelsByTaskId = new Map<string, { name: string; color: string }[]>();
  if (scopeTaskIds.length > 0) {
    const labelRows = await db
      .select({
        taskId: labelTable.taskId,
        name: labelTable.name,
        color: labelTable.color,
      })
      .from(labelTable)
      .where(
        and(
          inArray(labelTable.taskId, scopeTaskIds),
          isNull(labelTable.deletionStartedAt),
        ),
      );
    for (const lbl of labelRows) {
      if (!lbl.taskId) continue;
      const list = labelsByTaskId.get(lbl.taskId) ?? [];
      list.push({ name: lbl.name, color: lbl.color });
      labelsByTaskId.set(lbl.taskId, list);
    }
  }

  const breakdown = accumulateBreakdown(scopeRows, labelsByTaskId);

  return {
    cycle: { ...cycle, status, progress },
    today,
    initialScopePoints,
    days,
    series,
    breakdown,
    carriedOverTasks: [],
    outcomes: [],
  };
}
