import { count, eq, inArray, sql } from "drizzle-orm";
import db from "../database";
import {
  columnTable,
  cycleTaskOutcomeTable,
  taskTable,
  type CycleTaskOutcomeKind,
} from "../database/schema";
import { isCanceled, isCompleted, isStarted } from "./task-outcome-sql";

export type CycleProgress = {
  scopePoints: number;
  scopeCount: number;
  startedPoints: number;
  startedCount: number;
  completedPoints: number;
  completedCount: number;
  canceledPoints: number;
  canceledCount: number;
  carriedOverPoints: number;
  carriedOverCount: number;
  unestimatedCount: number;
};

export const EMPTY_CYCLE_PROGRESS: CycleProgress = {
  scopePoints: 0,
  scopeCount: 0,
  startedPoints: 0,
  startedCount: 0,
  completedPoints: 0,
  completedCount: 0,
  canceledPoints: 0,
  canceledCount: 0,
  carriedOverPoints: 0,
  carriedOverCount: 0,
  unestimatedCount: 0,
};

type DbExecutor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type RawCycleProgressRow = {
  cycleId: string | null;
  scopePoints: unknown;
  scopeCount: unknown;
  startedPoints: unknown;
  startedCount: unknown;
  completedPoints: unknown;
  completedCount: unknown;
  canceledPoints: unknown;
  canceledCount: unknown;
  carriedOverPoints?: unknown;
  carriedOverCount?: unknown;
  unestimatedCount: unknown;
};

export function normalizeCycleProgressRow(
  row: RawCycleProgressRow,
): CycleProgress {
  return {
    scopePoints: Number(row.scopePoints ?? 0),
    scopeCount: Number(row.scopeCount ?? 0),
    startedPoints: Number(row.startedPoints ?? 0),
    startedCount: Number(row.startedCount ?? 0),
    completedPoints: Number(row.completedPoints ?? 0),
    completedCount: Number(row.completedCount ?? 0),
    canceledPoints: Number(row.canceledPoints ?? 0),
    canceledCount: Number(row.canceledCount ?? 0),
    carriedOverPoints: Number(row.carriedOverPoints ?? 0),
    carriedOverCount: Number(row.carriedOverCount ?? 0),
    unestimatedCount: Number(row.unestimatedCount ?? 0),
  };
}

export function summarizeCycleTaskStates(
  tasks: {
    points: number | null;
    state: "todo" | "started" | "completed" | "canceled" | "carried_over";
  }[],
): CycleProgress {
  const result: CycleProgress = { ...EMPTY_CYCLE_PROGRESS };

  for (const task of tasks) {
    const pts = task.points ?? 0;

    if (task.state === "canceled") {
      result.canceledCount += 1;
      result.canceledPoints += pts;
      continue;
    }

    result.scopeCount += 1;
    result.scopePoints += pts;

    if (task.points === null) {
      result.unestimatedCount += 1;
    }

    if (task.state === "started") {
      result.startedCount += 1;
      result.startedPoints += pts;
    } else if (task.state === "completed") {
      result.completedCount += 1;
      result.completedPoints += pts;
    } else if (task.state === "carried_over") {
      result.carriedOverCount += 1;
      result.carriedOverPoints += pts;
    }
  }

  return result;
}

export function summarizeOutcomeRows(
  outcomes: { points: number | null; outcome: CycleTaskOutcomeKind }[],
): CycleProgress {
  return summarizeCycleTaskStates(
    outcomes.map((item) => ({
      points: item.points,
      state: item.outcome,
    })),
  );
}

export async function getCycleProgress(
  cycles: { id: string; closedAt: Date | null }[],
  executor: DbExecutor = db,
): Promise<Map<string, CycleProgress>> {
  const progressByCycle = new Map<string, CycleProgress>();

  if (cycles.length === 0) {
    return progressByCycle;
  }

  const openIds = cycles.filter((c) => c.closedAt === null).map((c) => c.id);
  const closedIds = cycles.filter((c) => c.closedAt !== null).map((c) => c.id);

  if (openIds.length > 0) {
    const openRows = await executor
      .select({
        cycleId: taskTable.cycleId,
        scopePoints: sql<number>`coalesce(sum(case when not ${isCanceled} then coalesce(${taskTable.estimate}, 0) else 0 end), 0)`,
        scopeCount: count(sql`case when not ${isCanceled} then 1 end`),
        startedPoints: sql<number>`coalesce(sum(case when ${isStarted} then coalesce(${taskTable.estimate}, 0) else 0 end), 0)`,
        startedCount: count(sql`case when ${isStarted} then 1 end`),
        completedPoints: sql<number>`coalesce(sum(case when ${isCompleted} then coalesce(${taskTable.estimate}, 0) else 0 end), 0)`,
        completedCount: count(sql`case when ${isCompleted} then 1 end`),
        canceledPoints: sql<number>`coalesce(sum(case when ${isCanceled} then coalesce(${taskTable.estimate}, 0) else 0 end), 0)`,
        canceledCount: count(sql`case when ${isCanceled} then 1 end`),
        unestimatedCount: count(
          sql`case when not ${isCanceled} and ${taskTable.estimate} is null then 1 end`,
        ),
      })
      .from(taskTable)
      .leftJoin(columnTable, eq(taskTable.columnId, columnTable.id))
      .where(inArray(taskTable.cycleId, openIds))
      .groupBy(taskTable.cycleId);

    for (const row of openRows) {
      if (!row.cycleId) continue;
      progressByCycle.set(row.cycleId, normalizeCycleProgressRow(row));
    }
  }

  if (closedIds.length > 0) {
    const closedRows = await executor
      .select({
        cycleId: cycleTaskOutcomeTable.cycleId,
        scopePoints: sql<number>`coalesce(sum(case when ${cycleTaskOutcomeTable.outcome} <> 'canceled' then coalesce(${cycleTaskOutcomeTable.points}, 0) else 0 end), 0)`,
        scopeCount: count(
          sql`case when ${cycleTaskOutcomeTable.outcome} <> 'canceled' then 1 end`,
        ),
        startedPoints: sql<number>`0`,
        startedCount: sql<number>`0`,
        completedPoints: sql<number>`coalesce(sum(case when ${cycleTaskOutcomeTable.outcome} = 'completed' then coalesce(${cycleTaskOutcomeTable.points}, 0) else 0 end), 0)`,
        completedCount: count(
          sql`case when ${cycleTaskOutcomeTable.outcome} = 'completed' then 1 end`,
        ),
        canceledPoints: sql<number>`coalesce(sum(case when ${cycleTaskOutcomeTable.outcome} = 'canceled' then coalesce(${cycleTaskOutcomeTable.points}, 0) else 0 end), 0)`,
        canceledCount: count(
          sql`case when ${cycleTaskOutcomeTable.outcome} = 'canceled' then 1 end`,
        ),
        carriedOverPoints: sql<number>`coalesce(sum(case when ${cycleTaskOutcomeTable.outcome} = 'carried_over' then coalesce(${cycleTaskOutcomeTable.points}, 0) else 0 end), 0)`,
        carriedOverCount: count(
          sql`case when ${cycleTaskOutcomeTable.outcome} = 'carried_over' then 1 end`,
        ),
        unestimatedCount: count(
          sql`case when ${cycleTaskOutcomeTable.outcome} <> 'canceled' and ${cycleTaskOutcomeTable.points} is null then 1 end`,
        ),
      })
      .from(cycleTaskOutcomeTable)
      .where(inArray(cycleTaskOutcomeTable.cycleId, closedIds))
      .groupBy(cycleTaskOutcomeTable.cycleId);

    for (const row of closedRows) {
      if (!row.cycleId) continue;
      progressByCycle.set(row.cycleId, normalizeCycleProgressRow(row));
    }
  }

  return progressByCycle;
}
