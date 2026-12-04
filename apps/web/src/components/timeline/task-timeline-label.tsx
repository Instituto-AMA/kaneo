import { AssigneeAvatar } from "@/components/task/properties/assignee-avatar";
import { getColumnIcon } from "@/lib/column";
import { cn } from "@/lib/cn";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";
import type { ScheduledTask } from "./scheduled-tasks";

type TaskTimelineLabelProps = {
  item: ScheduledTask;
  projectSlug: string | undefined;
  onOpen: (taskId: string) => void;
  /** The last task of its group closes the tree line. */
  last?: boolean;
};

/**
 * A dated task in the left column of a timeline: hung from its milestone or
 * project by a tree line, with its status, key, title and assignee.
 */
export function TaskTimelineLabel({
  item,
  projectSlug,
  onOpen,
  last = false,
}: TaskTimelineLabelProps) {
  const { task, state, column } = item;
  const key =
    projectSlug && task.number !== null
      ? `${projectSlug}-${task.number}`
      : null;
  const assigned = Boolean(task.assigneeId || task.userId);
  const statusTitle = getStatusDisplayLabel(task.status, column?.name);

  return (
    <div className="relative flex h-8 items-center gap-2 pr-2 pl-9">
      {/* Tree line from the parent's chevron down to this row. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0 left-[19px] w-px bg-border",
          last ? "h-1/2" : "h-full",
        )}
      />
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-[19px] h-px w-3 bg-border"
      />
      <span
        aria-hidden="true"
        title={statusTitle}
        className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-3.5"
      >
        {getColumnIcon(
          column?.slug ?? "planned",
          column?.isFinal,
          column?.icon,
        )}
      </span>
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        title={task.title}
        className="flex min-w-0 flex-1 items-baseline gap-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {key ? (
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {key}
          </span>
        ) : null}
        <span
          className={cn(
            "min-w-0 truncate text-[13px] text-foreground",
            state === "done" && "text-muted-foreground",
            state === "canceled" && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </span>
      </button>
      <span title={task.assigneeName ?? undefined} className="shrink-0">
        <AssigneeAvatar
          name={task.assigneeName}
          image={task.assigneeImage}
          assigned={assigned}
          className="size-5"
        />
      </span>
    </div>
  );
}
