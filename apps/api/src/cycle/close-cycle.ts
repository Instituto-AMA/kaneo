import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import {
  columnTable,
  cycleTable,
  cycleTaskOutcomeTable,
  projectCycleSettingsTable,
  taskTable,
  type CycleCadence,
  type CycleTaskOutcomeKind,
} from "../database/schema";
import { publishEvent } from "../events";
import {
  addDays,
  currentCycleStart,
  nextRange,
  todayIn,
} from "./cycle-calendar";
import { summarizeOutcomeRows } from "./cycle-progress";
import { isCanceled, isCompleted } from "./task-outcome-sql";
import { upsertCycleSnapshotValues } from "./upsert-cycle-snapshot";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type CloseCycleSettings = {
  cadence: CycleCadence;
  startWeekday: number;
  timeZone: string;
};

const DEFAULT_CLOSE_SETTINGS: CloseCycleSettings = {
  cadence: "two_weeks",
  startWeekday: 1,
  timeZone: "UTC",
};

export async function closeCycleInTx(
  tx: Transaction,
  cycleId: string,
  settingsOverride?: CloseCycleSettings,
  now: Date = new Date(),
): Promise<{
  closed: boolean;
  projectId: string;
  nextCycleId: string | null;
}> {
  const [cycle] = await tx
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.id, cycleId))
    .limit(1)
    .for("update");

  if (!cycle) {
    throw new HTTPException(404, { message: "Cycle not found" });
  }

  if (cycle.closedAt !== null) {
    return {
      closed: false,
      projectId: cycle.projectId,
      nextCycleId: null,
    };
  }

  let settings = settingsOverride;
  if (!settings) {
    const [row] = await tx
      .select()
      .from(projectCycleSettingsTable)
      .where(eq(projectCycleSettingsTable.projectId, cycle.projectId))
      .limit(1)
      .for("update");

    settings = row
      ? {
          cadence: row.cadence,
          startWeekday: row.startWeekday,
          timeZone: row.timeZone,
        }
      : DEFAULT_CLOSE_SETTINGS;
  }

  const today = todayIn(settings.timeZone, now);

  const cycleTasks = await tx
    .select({
      taskId: taskTable.id,
      points: taskTable.estimate,
      assigneeId: taskTable.userId,
      priority: taskTable.priority,
      milestoneId: taskTable.milestoneId,
      canceled: isCanceled,
      completed: isCompleted,
    })
    .from(taskTable)
    .leftJoin(columnTable, eq(taskTable.columnId, columnTable.id))
    .where(eq(taskTable.cycleId, cycle.id));

  const openCarryTasks = cycleTasks.filter(
    (task) => !task.canceled && !task.completed,
  );

  // Ensure the next active (non-off) open cycle exists whenever open tasks must
  // carry over, automatically skipping any queued off/recess periods.
  let [nextCycle] = await tx
    .select()
    .from(cycleTable)
    .where(
      and(
        eq(cycleTable.projectId, cycle.projectId),
        isNull(cycleTable.closedAt),
        eq(cycleTable.isOff, false),
        gt(cycleTable.number, cycle.number),
      ),
    )
    .orderBy(asc(cycleTable.number))
    .limit(1)
    .for("update");

  if (!nextCycle && openCarryTasks.length > 0) {
    const openFollowing = await tx
      .select({ endsOn: cycleTable.endsOn })
      .from(cycleTable)
      .where(
        and(
          eq(cycleTable.projectId, cycle.projectId),
          isNull(cycleTable.closedAt),
          gt(cycleTable.number, cycle.number),
        ),
      )
      .orderBy(asc(cycleTable.number));

    const latestEndsOn =
      openFollowing[openFollowing.length - 1]?.endsOn ?? cycle.endsOn;

    const candidateStart =
      latestEndsOn > today
        ? latestEndsOn
        : currentCycleStart(settings, today) > latestEndsOn
          ? currentCycleStart(settings, today)
          : latestEndsOn;
    const range = nextRange(settings.cadence, candidateStart);

    const [maxRow] = await tx
      .select({
        maxNumber: sql<number>`coalesce(max(${cycleTable.number}), 0)`,
      })
      .from(cycleTable)
      .where(eq(cycleTable.projectId, cycle.projectId));

    const nextNumber = Number(maxRow?.maxNumber ?? cycle.number) + 1;

    const [createdNext] = await tx
      .insert(cycleTable)
      .values({
        projectId: cycle.projectId,
        number: nextNumber,
        startsOn: range.startsOn,
        endsOn: range.endsOn,
      })
      .returning();

    nextCycle = createdNext;
  }

  const outcomeRows = cycleTasks.map((task) => {
    const outcome: CycleTaskOutcomeKind = task.canceled
      ? "canceled"
      : task.completed
        ? "completed"
        : "carried_over";

    return {
      cycleId: cycle.id,
      taskId: task.taskId,
      points: task.points,
      assigneeId: task.assigneeId,
      priority: task.priority,
      milestoneId: task.milestoneId,
      outcome,
      carriedToCycleId:
        outcome === "carried_over" ? (nextCycle?.id ?? null) : null,
    };
  });

  if (outcomeRows.length > 0) {
    await tx
      .insert(cycleTaskOutcomeTable)
      .values(outcomeRows)
      .onConflictDoUpdate({
        target: [cycleTaskOutcomeTable.cycleId, cycleTaskOutcomeTable.taskId],
        set: {
          points: sql`excluded.points`,
          assigneeId: sql`excluded.assignee_id`,
          priority: sql`excluded.priority`,
          milestoneId: sql`excluded.milestone_id`,
          outcome: sql`excluded.outcome`,
          carriedToCycleId: sql`excluded.carried_to_cycle_id`,
        },
      });
  }

  if (openCarryTasks.length > 0 && nextCycle) {
    await tx
      .update(taskTable)
      .set({ cycleId: nextCycle.id })
      .where(
        inArray(
          taskTable.id,
          openCarryTasks.map((task) => task.taskId),
        ),
      );
  }

  const summary = summarizeOutcomeRows(outcomeRows);
  const inclusiveEndDay = addDays(cycle.endsOn, -1);
  const rawFinalDay = today < inclusiveEndDay ? today : inclusiveEndDay;
  const finalDay = rawFinalDay < cycle.startsOn ? cycle.startsOn : rawFinalDay;

  await upsertCycleSnapshotValues(tx, {
    cycleId: cycle.id,
    day: finalDay,
    scopePoints: summary.scopePoints,
    scopeCount: summary.scopeCount,
    startedPoints: 0,
    completedPoints: summary.completedPoints,
    completedCount: summary.completedCount,
    unestimatedCount: summary.unestimatedCount,
  });

  await tx
    .update(cycleTable)
    .set({ closedAt: now })
    .where(eq(cycleTable.id, cycle.id));

  return {
    closed: true,
    projectId: cycle.projectId,
    nextCycleId: nextCycle?.id ?? null,
  };
}

export async function closeCycle(
  cycleId: string,
  now: Date = new Date(),
): Promise<{ closed: boolean; projectId: string; nextCycleId: string | null }> {
  const result = await db.transaction((tx) =>
    closeCycleInTx(tx, cycleId, undefined, now),
  );

  if (result.closed) {
    await publishEvent("project.updated", { projectId: result.projectId });
  }

  return result;
}
