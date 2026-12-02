import { sql } from "drizzle-orm";
import db from "../database";
import { cycleSnapshotTable } from "../database/schema";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "./cycle-progress";

type DbExecutor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function upsertCycleSnapshotValues(
  executor: DbExecutor,
  values: {
    cycleId: string;
    day: string;
    scopePoints: number;
    scopeCount: number;
    startedPoints: number;
    completedPoints: number;
    completedCount: number;
    unestimatedCount: number;
  },
): Promise<void> {
  await executor
    .insert(cycleSnapshotTable)
    .values(values)
    .onConflictDoUpdate({
      target: [cycleSnapshotTable.cycleId, cycleSnapshotTable.day],
      set: {
        scopePoints: sql`excluded.scope_points`,
        scopeCount: sql`excluded.scope_count`,
        startedPoints: sql`excluded.started_points`,
        completedPoints: sql`excluded.completed_points`,
        completedCount: sql`excluded.completed_count`,
        unestimatedCount: sql`excluded.unestimated_count`,
      },
    });
}

export async function upsertActiveCycleSnapshots(
  executor: DbExecutor,
  cycles: { id: string; day: string }[],
): Promise<void> {
  if (cycles.length === 0) {
    return;
  }

  const progressMap = await getCycleProgress(
    cycles.map((cycle) => ({ id: cycle.id, closedAt: null })),
    executor,
  );

  for (const cycle of cycles) {
    const progress = progressMap.get(cycle.id) ?? EMPTY_CYCLE_PROGRESS;
    await upsertCycleSnapshotValues(executor, {
      cycleId: cycle.id,
      day: cycle.day,
      scopePoints: progress.scopePoints,
      scopeCount: progress.scopeCount,
      startedPoints: progress.startedPoints,
      completedPoints: progress.completedPoints,
      completedCount: progress.completedCount,
      unestimatedCount: progress.unestimatedCount,
    });
  }
}
