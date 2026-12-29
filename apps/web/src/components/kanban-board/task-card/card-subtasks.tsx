import { useNavigate } from "@tanstack/react-router";
import type { SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import { TaskSelectionCheckbox } from "@/components/bulk-selection/task-selection-checkbox";
import { AssigneeAvatar } from "@/components/task/properties/assignee-avatar";
import { useProjectSlugs } from "@/components/task/sections/use-project-slugs";
import useGetTaskRelations from "@/hooks/queries/task-relation/use-get-task-relations";
import { useGetActiveWorkspaceUsers } from "@/hooks/queries/workspace-users/use-get-active-workspace-users";
import { cn } from "@/lib/cn";
import { getColumnIcon } from "@/lib/column";
import useBulkSelectionStore from "@/store/bulk-selection";
import type Task from "@/types/task";

const stop = (event: SyntheticEvent) => event.stopPropagation();

// The sortable card around this list starts a drag on mouse or touch down and
// opens the parent on click, so none of those may escape a subtask row.
const isolate = {
  onClick: stop,
  onMouseDown: stop,
  onPointerDown: stop,
  onTouchStart: stop,
};

type CardSubtasksProps = {
  task: Task;
  workspaceId: string;
};

/** The subtasks of one board card, listed beneath it and selectable in bulk. */
export function CardSubtasks({ task, workspaceId }: CardSubtasksProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: relations = [], isLoading } = useGetTaskRelations(task.id);
  const displayIdOf = useProjectSlugs(workspaceId);
  const { data: workspaceUsers } = useGetActiveWorkspaceUsers(workspaceId);
  const selectedTaskIds = useBulkSelectionStore(
    (state) => state.selectedTaskIds,
  );
  const canSelect = useBulkSelectionStore((state) => state.canSelect);
  const toggleSelection = useBulkSelectionStore(
    (state) => state.toggleSelection,
  );

  const subtasks = relations.flatMap((relation) =>
    relation.relationType === "subtask" &&
    relation.sourceTaskId === task.id &&
    relation.targetTask
      ? [relation.targetTask]
      : [],
  );

  const openTask = (subtask: Pick<Task, "id" | "projectId">) => {
    if (subtask.projectId === task.projectId) {
      navigate({ to: ".", search: { taskId: subtask.id } });
      return;
    }
    navigate({
      to: "/dashboard/workspace/$workspaceId/project/$projectId/task/$taskId",
      params: {
        workspaceId,
        projectId: subtask.projectId,
        taskId: subtask.id,
      },
    });
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only stops events from reaching the draggable card; the rows own interaction
    <div
      {...isolate}
      className="ms-3 mt-1 flex cursor-default flex-col gap-px border-board-card-border border-s ps-1.5"
    >
      {isLoading ? (
        <p className="px-2 py-1.5 text-muted-foreground text-xs">
          {t("common:empty.loading")}
        </p>
      ) : subtasks.length === 0 ? (
        <p className="px-2 py-1.5 text-muted-foreground text-xs">
          {t("tasks:subtasks.empty")}
        </p>
      ) : (
        subtasks.map((subtask) => {
          const selected = selectedTaskIds.has(subtask.id);
          // Bulk actions reach only this project's tasks.
          const selectable = canSelect && subtask.projectId === task.projectId;
          return (
            <div
              key={subtask.id}
              className={cn(
                "group flex h-8 min-w-0 items-center gap-2 rounded-md px-1.5 transition-colors hover:bg-accent",
                selected && "bg-board-card-selected",
              )}
            >
              <TaskSelectionCheckbox
                taskId={subtask.id}
                taskTitle={subtask.title}
                selected={selected}
                canSelect={selectable}
                onToggle={toggleSelection}
                onSelectRange={toggleSelection}
                className="size-3.5 shrink-0 group-hover:opacity-100"
              />
              <button
                type="button"
                onClick={() => openTask(subtask)}
                className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
                  {getColumnIcon(subtask.status, subtask.isCompleted)}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {displayIdOf(subtask.projectId, subtask.number)}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-[13px]",
                    subtask.isCompleted
                      ? "text-muted-foreground line-through"
                      : "text-foreground",
                  )}
                >
                  {subtask.title}
                </span>
              </button>
              <AssigneeAvatar
                name={subtask.assigneeName}
                image={
                  workspaceUsers?.members?.find(
                    (member) => member.userId === subtask.userId,
                  )?.user?.image
                }
                assigned={Boolean(subtask.userId)}
              />
            </div>
          );
        })
      )}
    </div>
  );
}
