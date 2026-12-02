import { sql } from "drizzle-orm";
import { columnTable, taskTable } from "../database/schema";
import { CANCELED_COLUMN_SLUGS } from "../milestone/canceled-column-slugs";

// An archived task counts as completed even if it sat in a canceled column.
// A backlog task has no column, so the comparison is null there: coalesce
// keeps it a plain false instead of dropping the task from every count.
export const isCanceled = sql<boolean>`coalesce(${taskTable.status} <> 'archived' and ${columnTable.isFinal} = true and regexp_replace(${columnTable.slug}, '-[0-9]+$', '') in (${sql.join(
  CANCELED_COLUMN_SLUGS.map((slug) => sql`${slug}`),
  sql`, `,
)}), false)`;

export const isCompleted = sql<boolean>`coalesce(not ${isCanceled} and (coalesce(${columnTable.isFinal}, false) = true or ${taskTable.status} in ('done', 'archived')), false)`;

// Started means active workflow progress: not planned, not in a final column,
// not completed/canceled, and past the project's first workflow column.
export const isStarted = sql<boolean>`coalesce(
  not ${isCanceled}
  and not ${isCompleted}
  and ${taskTable.status} <> 'planned'
  and ${columnTable.id} is not null
  and ${columnTable.isFinal} = false
  and ${columnTable.position} > (
    select min(c_min.position)
    from "column" c_min
    where c_min.project_id = ${taskTable.projectId}
      and c_min.is_final = false
  ),
  false
)`;
