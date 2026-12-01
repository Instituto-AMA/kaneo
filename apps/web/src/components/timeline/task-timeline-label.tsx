import { cn } from "@/lib/cn";
import type { ScheduledTask } from "./scheduled-tasks";

type TaskTimelineLabelProps = {
  item: ScheduledTask;
  projectSlug: string | undefined;
  onOpen: (taskId: string) => void;
};

/** A dated task's name in the left column of a timeline, indented. */
export function TaskTimelineLabel({
  item,
  projectSlug,
  onOpen,
}: TaskTimelineLabelProps) {
  const { task, state } = item;
  const key =
    projectSlug && task.number !== null
      ? `${projectSlug}-${task.number}`
      : null;

  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      title={task.title}
      className="flex h-8 w-full min-w-0 items-center gap-2 pr-3 pl-9 text-left text-xs transition-colors hover:bg-accent/50"
    >
      {key ? (
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {key}
        </span>
      ) : null}
      <span
        className={cn(
          "min-w-0 truncate text-foreground/90",
          state === "canceled" && "text-muted-foreground line-through",
          state === "done" && "text-muted-foreground",
        )}
      >
        {task.title}
      </span>
    </button>
  );
}
