import { count, eq, inArray, sql } from "drizzle-orm";
import db from "../../database";
import { columnTable, taskTable } from "../../database/schema";
import { CANCELED_COLUMN_SLUGS } from "../canceled-column-slugs";

export type MilestoneProgress = {
  total: number;
  completed: number;
  planned: number;
  canceled: number;
};

export const EMPTY_PROGRESS: MilestoneProgress = {
  total: 0,
  completed: 0,
  planned: 0,
  canceled: 0,
};

// An archived task counts as completed even if it sat in a canceled column.
// A backlog task has no column, so the comparison is null there: coalesce
// keeps it a plain false instead of dropping the task from every count.
const isCanceled = sql`coalesce(${taskTable.status} <> 'archived' and ${columnTable.isFinal} = true and regexp_replace(${columnTable.slug}, '-[0-9]+$', '') in (${sql.join(
  CANCELED_COLUMN_SLUGS.map((slug) => sql`${slug}`),
  sql`, `,
)}), false)`;

export async function getMilestoneProgress(
  milestoneIds: string[],
): Promise<Map<string, MilestoneProgress>> {
  const progressByMilestone = new Map<string, MilestoneProgress>();

  if (milestoneIds.length === 0) {
    return progressByMilestone;
  }

  // Aggregate in the database: the roadmap and the milestone list only need
  // a few numbers per milestone, not the tasks themselves. Canceled tasks
  // leave the total, the way Linear leaves them out of a milestone's scope.
  const rows = await db
    .select({
      milestoneId: taskTable.milestoneId,
      total: count(sql`case when not ${isCanceled} then 1 end`),
      completed: count(
        sql`case when not ${isCanceled} and (${columnTable.isFinal} = true or ${taskTable.status} in ('done', 'archived')) then 1 end`,
      ),
      planned: count(sql`case when ${taskTable.status} = 'planned' then 1 end`),
      canceled: count(sql`case when ${isCanceled} then 1 end`),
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
      canceled: Number(row.canceled),
    });
  }

  return progressByMilestone;
}
