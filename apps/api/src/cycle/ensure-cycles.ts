import { asc, eq } from "drizzle-orm";
import db from "../database";
import { cycleTable, projectCycleSettingsTable } from "../database/schema";
import { publishEvent } from "../events";
import { closeCycleInTx } from "./close-cycle";
import { todayIn } from "./cycle-calendar";
import { planCycles } from "./plan-cycles";
import { upsertActiveCycleSnapshots } from "./upsert-cycle-snapshot";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type EnsureCyclesResult = {
  enabled: boolean;
  closedCount: number;
  createdCount: number;
  updatedCount: number;
};

async function ensureCyclesInTx(
  projectId: string,
  tx: Transaction,
  now: Date,
): Promise<EnsureCyclesResult> {
  const [settings] = await tx
    .select()
    .from(projectCycleSettingsTable)
    .where(eq(projectCycleSettingsTable.projectId, projectId))
    .limit(1)
    .for("update");

  if (!settings || !settings.enabled) {
    return {
      enabled: false,
      closedCount: 0,
      createdCount: 0,
      updatedCount: 0,
    };
  }

  const today = todayIn(settings.timeZone, now);

  const initialCycles = await tx
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.projectId, projectId))
    .orderBy(asc(cycleTable.number))
    .for("update");

  let closedCount = 0;
  for (const cycle of initialCycles) {
    if (cycle.closedAt === null && cycle.endsOn <= today) {
      const outcome = await closeCycleInTx(
        tx,
        cycle.id,
        {
          cadence: settings.cadence,
          startWeekday: settings.startWeekday,
          timeZone: settings.timeZone,
        },
        now,
      );
      if (outcome.closed) {
        closedCount += 1;
      }
    }
  }

  const cyclesAfterClose =
    closedCount > 0
      ? await tx
          .select()
          .from(cycleTable)
          .where(eq(cycleTable.projectId, projectId))
          .orderBy(asc(cycleTable.number))
          .for("update")
      : initialCycles;

  const plan = planCycles(
    cyclesAfterClose,
    {
      cadence: settings.cadence,
      startWeekday: settings.startWeekday,
      upcomingCount: settings.upcomingCount,
    },
    today,
  );

  for (const update of plan.toUpdate) {
    await tx
      .update(cycleTable)
      .set({
        startsOn: update.startsOn,
        endsOn: update.endsOn,
      })
      .where(eq(cycleTable.id, update.id));
  }

  if (plan.toCreate.length > 0) {
    await tx.insert(cycleTable).values(
      plan.toCreate.map((planned) => ({
        projectId,
        number: planned.number,
        startsOn: planned.startsOn,
        endsOn: planned.endsOn,
      })),
    );
  }

  const finalCycles =
    plan.toCreate.length > 0 || plan.toUpdate.length > 0
      ? await tx
          .select({
            id: cycleTable.id,
            startsOn: cycleTable.startsOn,
            endsOn: cycleTable.endsOn,
            isOff: cycleTable.isOff,
            closedAt: cycleTable.closedAt,
          })
          .from(cycleTable)
          .where(eq(cycleTable.projectId, projectId))
          .orderBy(asc(cycleTable.number))
      : cyclesAfterClose;

  const activeSnapshots = finalCycles
    .filter(
      (cycle) =>
        cycle.closedAt === null &&
        !cycle.isOff &&
        cycle.startsOn <= today &&
        today < cycle.endsOn,
    )
    .map((cycle) => ({ id: cycle.id, day: today }));

  await upsertActiveCycleSnapshots(tx, activeSnapshots);

  return {
    enabled: true,
    closedCount,
    createdCount: plan.toCreate.length,
    updatedCount: plan.toUpdate.length,
  };
}

export async function ensureCycles(
  projectId: string,
  tx?: Transaction,
  now: Date = new Date(),
): Promise<EnsureCyclesResult> {
  if (tx) {
    return ensureCyclesInTx(projectId, tx, now);
  }

  const result = await db.transaction((innerTx) =>
    ensureCyclesInTx(projectId, innerTx, now),
  );

  if (result.closedCount > 0) {
    await publishEvent("project.updated", { projectId });
  }

  return result;
}
