import { eq, max } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { publishEvent } from "../../events";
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
  },
) {
  const startDate = parseMilestoneDate(body.startDate) ?? null;
  const targetDate = parseMilestoneDate(body.targetDate) ?? null;

  assertMilestoneRange(startDate, targetDate);

  const [maxPositionResult] = await db
    .select({ maxPosition: max(milestoneTable.position) })
    .from(milestoneTable)
    .where(eq(milestoneTable.projectId, projectId));

  const [created] = await db
    .insert(milestoneTable)
    .values({
      projectId,
      name: body.name,
      description: body.description ?? null,
      startDate,
      targetDate,
      position: (maxPositionResult?.maxPosition ?? 0) + 1,
    })
    .returning();

  if (!created) {
    throw new HTTPException(500, { message: "Failed to create milestone" });
  }

  await publishEvent("project.updated", { projectId });

  return created;
}

export default createMilestone;
