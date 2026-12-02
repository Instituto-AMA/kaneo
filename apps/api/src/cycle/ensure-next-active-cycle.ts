import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import type db from "../database";
import { cycleTable, type CycleCadence } from "../database/schema";
import { currentCycleStart, nextRange } from "./cycle-calendar";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function ensureNextActiveCycleInTx(
  tx: Transaction,
  options: {
    projectId: string;
    afterNumber: number;
    fallbackEndsOn: string;
    settings: {
      cadence: CycleCadence;
      startWeekday: number;
    };
    today?: string;
    createIfMissing?: boolean;
  },
) {
  const {
    projectId,
    afterNumber,
    fallbackEndsOn,
    settings,
    today,
    createIfMissing = true,
  } = options;

  const [existingNext] = await tx
    .select()
    .from(cycleTable)
    .where(
      and(
        eq(cycleTable.projectId, projectId),
        isNull(cycleTable.closedAt),
        eq(cycleTable.isOff, false),
        gt(cycleTable.number, afterNumber),
      ),
    )
    .orderBy(asc(cycleTable.number))
    .limit(1)
    .for("update");

  if (existingNext || !createIfMissing) {
    return existingNext;
  }

  const openFollowing = await tx
    .select({ endsOn: cycleTable.endsOn })
    .from(cycleTable)
    .where(
      and(
        eq(cycleTable.projectId, projectId),
        isNull(cycleTable.closedAt),
        gt(cycleTable.number, afterNumber),
      ),
    )
    .orderBy(asc(cycleTable.number));

  const latestEndsOn =
    openFollowing[openFollowing.length - 1]?.endsOn ?? fallbackEndsOn;

  let candidateStart = latestEndsOn;
  if (today && latestEndsOn <= today) {
    const alignedToday = currentCycleStart(settings, today);
    if (alignedToday > latestEndsOn) {
      candidateStart = alignedToday;
    }
  }

  const range = nextRange(settings.cadence, candidateStart);

  const [maxRow] = await tx
    .select({
      maxNumber: sql<number>`coalesce(max(${cycleTable.number}), 0)`,
    })
    .from(cycleTable)
    .where(eq(cycleTable.projectId, projectId));

  const nextNumber = Number(maxRow?.maxNumber ?? afterNumber) + 1;

  const [created] = await tx
    .insert(cycleTable)
    .values({
      projectId,
      number: nextNumber,
      startsOn: range.startsOn,
      endsOn: range.endsOn,
    })
    .returning();

  return created;
}
