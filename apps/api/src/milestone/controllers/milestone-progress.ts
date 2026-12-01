import { count, eq, inArray, sql } from "drizzle-orm";
import db from "../../database";
import { columnTable, taskTable } from "../../database/schema";

export type MilestoneProgress = {
  total: number;
  completed: number;
  planned: number;
};

export const EMPTY_PROGRESS: MilestoneProgress = {
  total: 0,
  completed: 0,
  planned: 0,
};

export async function getMilestoneProgress(
  milestoneIds: string[],
): Promise<Map<string, MilestoneProgress>> {
  const progressByMilestone = new Map<string, MilestoneProgress>();

  if (milestoneIds.length === 0) {
    return progressByMilestone;
  }

  // Aggregate in the database: the roadmap and the milestone list only need
  // three numbers per milestone, not the tasks themselves.
  const rows = await db
    .select({
      milestoneId: taskTable.milestoneId,
      total: count(),
      completed: count(
        sql`case when ${columnTable.isFinal} = true or ${taskTable.status} in ('done', 'archived') then 1 end`,
      ),
      planned: count(sql`case when ${taskTable.status} = 'planned' then 1 end`),
    })
    .from(taskTable)
    .leftJoin(columnTable, eq(taskTable.columnId, columnTable.id))
    .where(inArray(taskTable.milestoneId, milestoneIds))
    .groupBy(taskTable.milestoneId);

  for (const row of rows) {
    if (!row.milestoneId) {
      continue;
    }

    progressByMilestone.set(row.milestoneId, {
      total: Number(row.total),
      completed: Number(row.completed),
      planned: Number(row.planned),
    });
  }

  return progressByMilestone;
}
