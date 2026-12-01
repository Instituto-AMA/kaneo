import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { getBlockedBy, replaceBlockedBy } from "./milestone-dependencies";
import { parseCheckpoints } from "./parse-checkpoints";
import {
  assertMilestoneRange,
  parseMilestoneDate,
} from "./parse-milestone-dates";

async function updateMilestone(
  id: string,
  body: {
    name?: string;
    description?: string | null;
    startDate?: string | null;
    targetDate?: string | null;
    checkpoints?: { id?: string; name: string; date: string }[];
    blockedBy?: string[];
  },
) {
  const existing = await db.query.milestoneTable.findFirst({
    where: eq(milestoneTable.id, id),
  });

  if (!existing) {
    throw new HTTPException(404, { message: "Milestone not found" });
  }

  const parsedStartDate = parseMilestoneDate(body.startDate);
  const parsedTargetDate = parseMilestoneDate(body.targetDate);

  // Only the fields sent change; the rest keep their stored values.
  const startDate =
    parsedStartDate === undefined ? existing.startDate : parsedStartDate;
  const targetDate =
    parsedTargetDate === undefined ? existing.targetDate : parsedTargetDate;

  assertMilestoneRange(startDate, targetDate);

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(milestoneTable)
      .set({
        // Always set: a request that only changes blockedBy still touches the
        // milestone, and an empty SET is not valid SQL.
        updatedAt: new Date(),
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && {
          description: body.description,
        }),
        ...(parsedStartDate !== undefined && { startDate: parsedStartDate }),
        ...(parsedTargetDate !== undefined && {
          targetDate: parsedTargetDate,
        }),
        ...(body.checkpoints !== undefined && {
          checkpoints: parseCheckpoints(body.checkpoints),
        }),
      })
      .where(eq(milestoneTable.id, id))
      .returning();

    if (!row) {
      throw new HTTPException(500, { message: "Failed to update milestone" });
    }

    const blockedBy =
      body.blockedBy !== undefined
        ? await replaceBlockedBy(tx, row, body.blockedBy)
        : ((await getBlockedBy(tx, [row.id])).get(row.id) ?? []);
    return { ...row, blockedBy };
  });

  await publishEvent("project.updated", { projectId: updated.projectId });

  return updated;
}

export default updateMilestone;
