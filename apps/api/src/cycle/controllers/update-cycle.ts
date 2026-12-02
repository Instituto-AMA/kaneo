import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  columnTable,
  cycleTable,
  projectCycleSettingsTable,
  taskTable,
} from "../../database/schema";
import { publishEvent } from "../../events";
import { diffDays, nextRange, todayIn } from "../cycle-calendar";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "../cycle-progress";
import { ensureCycles } from "../ensure-cycles";
import { cascadeFollowingCycles } from "../plan-cycles";
import { isCanceled, isCompleted } from "../task-outcome-sql";
import { classifyCycleStatus, defaultCycleSettings } from "./cycle-settings";

export type UpdateCycleInput = {
  name?: string | null;
  description?: string | null;
  startsOn?: string;
  endsOn?: string;
  resetDates?: boolean;
  isOff?: boolean;
};

export default async function updateCycle(id: string, body: UpdateCycleInput) {
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(cycleTable)
      .where(eq(cycleTable.id, id))
      .limit(1)
      .for("update");

    if (!existing) {
      throw new HTTPException(404, { message: "Cycle not found" });
    }

    const [settingsRow] = await tx
      .select()
      .from(projectCycleSettingsTable)
      .where(eq(projectCycleSettingsTable.projectId, existing.projectId))
      .limit(1)
      .for("update");

    const settings = settingsRow ?? defaultCycleSettings(existing.projectId);

    const touchesSchedule =
      body.startsOn !== undefined ||
      body.endsOn !== undefined ||
      body.resetDates === true ||
      body.isOff !== undefined;

    if (existing.closedAt !== null && touchesSchedule) {
      throw new HTTPException(400, {
        message: "Closed cycle schedule cannot be modified",
      });
    }

    const normalizedName =
      body.name === undefined ? existing.name : body.name?.trim() || null;
    const normalizedDescription =
      body.description === undefined
        ? existing.description
        : (body.description ?? null);

    let nextStartsOn = existing.startsOn;
    let nextEndsOn = existing.endsOn;
    let nextIsManual = existing.isManual;
    const nextIsOff = body.isOff ?? existing.isOff;

    if (touchesSchedule) {
      const openCycles = await tx
        .select()
        .from(cycleTable)
        .where(
          and(
            eq(cycleTable.projectId, existing.projectId),
            isNull(cycleTable.closedAt),
          ),
        )
        .orderBy(asc(cycleTable.number))
        .for("update");

      if (body.startsOn !== undefined || body.endsOn !== undefined) {
        nextStartsOn = body.startsOn ?? existing.startsOn;
        nextEndsOn = body.endsOn ?? existing.endsOn;

        if (nextStartsOn >= nextEndsOn) {
          throw new HTTPException(400, {
            message: "Cycle end date must be after start date",
          });
        }

        const spanDays = diffDays(nextStartsOn, nextEndsOn);
        if (spanDays < 1 || spanDays > 366) {
          throw new HTTPException(400, {
            message: "Cycle duration must be between 1 and 366 days",
          });
        }

        const precedingOpen = openCycles.filter(
          (c) => c.number < existing.number,
        );
        const prevOpen = precedingOpen[precedingOpen.length - 1];
        if (prevOpen && nextStartsOn < prevOpen.endsOn) {
          throw new HTTPException(400, {
            message: "Cycle start date overlaps the previous open cycle",
          });
        }

        nextIsManual = true;

        await tx
          .update(cycleTable)
          .set({
            name: normalizedName,
            description: normalizedDescription,
            startsOn: nextStartsOn,
            endsOn: nextEndsOn,
            isManual: true,
            isOff: nextIsOff,
          })
          .where(eq(cycleTable.id, existing.id));

        const followingOpen = openCycles.filter(
          (c) => c.number > existing.number,
        );
        const cascaded = cascadeFollowingCycles(nextEndsOn, followingOpen, {
          cadence: settings.cadence,
        });
        for (const item of cascaded) {
          await tx
            .update(cycleTable)
            .set({ startsOn: item.startsOn, endsOn: item.endsOn })
            .where(eq(cycleTable.id, item.id));
        }
      } else {
        if (body.resetDates === true) {
          nextIsManual = false;
        }
        await tx
          .update(cycleTable)
          .set({
            name: normalizedName,
            description: normalizedDescription,
            isManual: nextIsManual,
            isOff: nextIsOff,
          })
          .where(eq(cycleTable.id, existing.id));
      }

      if (settingsRow?.enabled) {
        await ensureCycles(existing.projectId, tx, now);
      }

      if (nextIsOff) {
        const assignedTasks = await tx
          .select({
            id: taskTable.id,
            canceled: isCanceled,
            completed: isCompleted,
          })
          .from(taskTable)
          .leftJoin(columnTable, eq(taskTable.columnId, columnTable.id))
          .where(eq(taskTable.cycleId, existing.id));

        if (assignedTasks.length > 0) {
          const openTaskIds = assignedTasks
            .filter((t) => !t.canceled && !t.completed)
            .map((t) => t.id);

          if (openTaskIds.length > 0) {
            let [nextActiveCycle] = await tx
              .select()
              .from(cycleTable)
              .where(
                and(
                  eq(cycleTable.projectId, existing.projectId),
                  isNull(cycleTable.closedAt),
                  eq(cycleTable.isOff, false),
                  gt(cycleTable.number, existing.number),
                ),
              )
              .orderBy(asc(cycleTable.number))
              .limit(1)
              .for("update");

            if (!nextActiveCycle) {
              const allOpen = await tx
                .select({ endsOn: cycleTable.endsOn })
                .from(cycleTable)
                .where(
                  and(
                    eq(cycleTable.projectId, existing.projectId),
                    isNull(cycleTable.closedAt),
                  ),
                )
                .orderBy(asc(cycleTable.number));

              const tailEndsOn =
                allOpen[allOpen.length - 1]?.endsOn ?? nextEndsOn;
              const range = nextRange(settings.cadence, tailEndsOn);

              const [maxRow] = await tx
                .select({
                  maxNumber: sql<number>`coalesce(max(${cycleTable.number}), 0)`,
                })
                .from(cycleTable)
                .where(eq(cycleTable.projectId, existing.projectId));

              const [created] = await tx
                .insert(cycleTable)
                .values({
                  projectId: existing.projectId,
                  number: Number(maxRow?.maxNumber ?? existing.number) + 1,
                  startsOn: range.startsOn,
                  endsOn: range.endsOn,
                })
                .returning();

              nextActiveCycle = created;
            }

            if (nextActiveCycle) {
              await tx
                .update(taskTable)
                .set({ cycleId: nextActiveCycle.id })
                .where(inArray(taskTable.id, openTaskIds));
            }
          }

          await tx
            .update(taskTable)
            .set({ cycleId: null })
            .where(eq(taskTable.cycleId, existing.id));
        }
      }
    } else {
      await tx
        .update(cycleTable)
        .set({
          name: normalizedName,
          description: normalizedDescription,
        })
        .where(eq(cycleTable.id, existing.id));
    }

    const [reloaded] = await tx
      .select()
      .from(cycleTable)
      .where(eq(cycleTable.id, existing.id))
      .limit(1);

    if (!reloaded) {
      throw new HTTPException(500, { message: "Failed to update cycle" });
    }

    return { updated: reloaded, settings };
  });

  const today = todayIn(result.settings.timeZone, now);
  const progressByCycle = await getCycleProgress([result.updated]);

  await publishEvent("project.updated", {
    projectId: result.updated.projectId,
  });

  return {
    ...result.updated,
    status: classifyCycleStatus(result.updated, today),
    progress: progressByCycle.get(result.updated.id) ?? EMPTY_CYCLE_PROGRESS,
  };
}
