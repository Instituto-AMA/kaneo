import { eq, max } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { replaceBlockedBy } from "./milestone-dependencies";
import { parseCheckpoints } from "./parse-checkpoints";
import {
  assertMilestoneRange,
  parseMilestoneDate,
} from "./parse-milestone-dates";

async function createMilestone(
  projectId: string,
  body: {
    name: string;
    description?: string | null;
    startDate?: string | null;
    targetDate?: string | null;
    checkpoints?: { id?: string; name: string; date: string }[];
    blockedBy?: string[];
  },
) {
  const startDate = parseMilestoneDate(body.startDate) ?? null;
  const targetDate = parseMilestoneDate(body.targetDate) ?? null;

  assertMilestoneRange(startDate, targetDate);

  const created = await db.transaction(async (tx) => {
    const [maxPositionResult] = await tx
      .select({ maxPosition: max(milestoneTable.position) })
      .from(milestoneTable)
      .where(eq(milestoneTable.projectId, projectId));

    const [row] = await tx
      .insert(milestoneTable)
      .values({
        projectId,
        name: body.name,
        description: body.description ?? null,
        startDate,
        targetDate,
        checkpoints: parseCheckpoints(body.checkpoints ?? []),
        position: (maxPositionResult?.maxPosition ?? 0) + 1,
      })
      .returning();

    if (!row) {
      throw new HTTPException(500, { message: "Failed to create milestone" });
    }

    const blockedBy = await replaceBlockedBy(tx, row, body.blockedBy ?? []);
    return { ...row, blockedBy };
  });

  await publishEvent("project.updated", { projectId });

  return created;
}

export default createMilestone;
