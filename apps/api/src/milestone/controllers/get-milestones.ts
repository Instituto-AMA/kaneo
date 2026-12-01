import { asc, eq } from "drizzle-orm";
import db from "../../database";
import { milestoneTable } from "../../database/schema";
import { EMPTY_PROGRESS, getMilestoneProgress } from "./milestone-progress";

async function getMilestones(projectId: string) {
  const milestones = await db
    .select()
    .from(milestoneTable)
    .where(eq(milestoneTable.projectId, projectId))
    .orderBy(
      asc(milestoneTable.position),
      asc(milestoneTable.createdAt),
      asc(milestoneTable.id),
    );

  // One progress lookup for the whole list keeps the query count fixed.
  const progress = await getMilestoneProgress(
    milestones.map((milestone) => milestone.id),
  );

  return milestones.map((milestone) => ({
    ...milestone,
    progress: progress.get(milestone.id) ?? EMPTY_PROGRESS,
  }));
}

export default getMilestones;
