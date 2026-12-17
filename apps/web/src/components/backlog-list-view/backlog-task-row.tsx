import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useNavigate } from "@tanstack/react-router";
import { Trash2Icon } from "lucide-react";
import { type CSSProperties, memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { TaskSelectionCheckbox } from "@/components/bulk-selection/task-selection-checkbox";
import { useRestoreTaskFocus } from "@/components/project/task-view-keys/use-restore-task-focus";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteTask } from "@/hooks/mutations/task/use-delete-task";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import useActiveWorkspace from "@/hooks/queries/workspace/use-active-workspace";
import { useGetActiveWorkspaceUsers } from "@/hooks/queries/workspace-users/use-get-active-workspace-users";
import { useTaskHoverPrefetch } from "@/hooks/use-task-hover-prefetch";
import { cn } from "@/lib/cn";
import { isTaskCompleted } from "@/lib/due-date-status";
import { isKeyboardFocus } from "@/lib/is-keyboard-focus";
import { isOwnDomEvent } from "@/lib/is-own-dom-event";
import { EASE_OUT_CSS } from "@/lib/motion";
import { toast } from "@/lib/toast";
import useBacklogBulkSelectionStore from "@/store/backlog-bulk-selection";
import type Task from "@/types/task";
import TaskCardContextMenuContent from "../kanban-board/task-card-context-menu/task-card-context-menu-content";
import { TaskRowBody } from "../list-view/task-row-body";
import { ContextMenu, ContextMenuTrigger } from "../ui/context-menu";

type BacklogTaskRowProps = {
  task: Task;
  disableDragDrop?: boolean;
};

const BacklogTaskRow = memo(function BacklogTaskRow({
  task,
  disableDragDrop = false,
}: BacklogTaskRowProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: disableDragDrop,
    transition: { duration: 200, easing: EASE_OUT_CSS },
  });

  const projectId = useCachedProject((project) => project.id);
  const projectSlug = useCachedProject((project) => project.slug);
  const projectColumns = useCachedProject((project) => project.columns);
  const taskIsCompleted = isTaskCompleted(task.status, projectColumns);
  const { data: workspace } = useActiveWorkspace();
  const [isDeleteTaskModalOpen, setIsDeleteTaskModalOpen] = useState<
    boolean | null
  >(null);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);
  const { mutateAsync: deleteTask } = useDeleteTask();
  const toggleSelection = useBacklogBulkSelectionStore(
    (state) => state.toggleSelection,
  );
  const selectRange = useBacklogBulkSelectionStore(
    (state) => state.selectRange,
  );
  const setFocusedTask = useBacklogBulkSelectionStore(
    (state) => state.setFocusedTask,
  );
  useRestoreTaskFocus(task.id, useBacklogBulkSelectionStore);
  const setSelectionAnchor = useBacklogBulkSelectionStore(
    (state) => state.setSelectionAnchor,
  );
  const isTaskSelected = useBacklogBulkSelectionStore((state) =>
    state.selectedTaskIds.has(task.id),
  );
  const canSelect = useBacklogBulkSelectionStore((state) => state.canSelect);
  const isTaskFocused = useBacklogBulkSelectionStore(
    (state) => state.focusedTaskId === task.id,
  );

  const hoverPrefetch = useTaskHoverPrefetch(task.id);
  const { data: workspaceUsers } = useGetActiveWorkspaceUsers(
    workspace?.id ?? "",
  );

  const assignee = useMemo(() => {
    return workspaceUsers?.members?.find(
      (member) => member.userId === task.userId,
    );
  }, [workspaceUsers, task.userId]);

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: transition || `transform 200ms ${EASE_OUT_CSS}`,
    touchAction: isDragging ? "none" : "auto",
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!projectId || !task || !isOwnDomEvent(e)) return;
    if (e.defaultPrevented) return;

    if (e.shiftKey) {
      e.preventDefault();
      selectRange(task.id);
      return;
    }

    if (e.metaKey || e.ctrlKey) {
      e.preventDefault();
      toggleSelection(task.id);
      return;
    }

    setSelectionAnchor(task.id);
    const currentParams = new URLSearchParams(window.location.search);
    const currentTaskId = currentParams.get("taskId");

    if (currentTaskId === task.id) {
      navigate({
        to: ".",
        search: {},
      });
    } else {
      navigate({
        to: ".",
        search: { taskId: task.id },
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.target !== e.currentTarget) return;
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      selectRange(task.id);
    }
  };

  const handleDeleteTask = async () => {
    try {
      await deleteTask(task.id);
      toast.success(t("tasks:delete.success"), { icon: Trash2Icon });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("tasks:delete.error"),
      );
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-kaneo-sortable
      className={cn(
        "group/row flex select-none items-stretch border-b border-border/50 transition-colors duration-150",
        isDragging && "opacity-50",
        isTaskSelected &&
          "bg-accent/60 shadow-sm ring-1 ring-inset ring-ring/30",
        isTaskFocused && "ring-1 ring-board-card-focus ring-inset",
      )}
    >
      {(canSelect || isTaskSelected) && (
        <div
          className={cn(
            "flex shrink-0 items-center pl-3",
            isTaskSelected ? "bg-accent/45" : "group-hover/row:bg-accent/60",
          )}
        >
          <TaskSelectionCheckbox
            taskId={task.id}
            taskTitle={task.title}
            selected={isTaskSelected}
            canSelect={canSelect}
            onToggle={toggleSelection}
            onSelectRange={selectRange}
            className="touch-hitbox relative size-4 group-hover/row:opacity-100"
          />
        </div>
      )}

      <ContextMenu
        onOpenChange={(open) => {
          if (open) setHasOpenedMenu(true);
        }}
      >
        <ContextMenuTrigger asChild>
          {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- false positive for onClick and onKeyDown */}
          <div
            onClick={handleClick}
            className={cn(
              "group relative flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-3 pr-3.5 pl-2 outline-none transition-colors",
              isTaskSelected ? "bg-accent/45" : "group-hover/row:bg-accent/60",
            )}
            data-task-id={task.id}
            data-shortcut-surface
            {...attributes}
            {...listeners}
            {...hoverPrefetch}
            onKeyDown={handleKeyDown}
            onFocus={(event) => {
              if (event.target !== event.currentTarget) return;
              setFocusedTask(isKeyboardFocus(event) ? task.id : null);
            }}
          >
            <TaskRowBody
              task={task}
              projectSlug={projectSlug}
              workspaceId={workspace?.id ?? ""}
              isCompleted={taskIsCompleted}
              assigneeName={assignee?.user?.name ?? task.assigneeName}
              assigneeImage={assignee?.user?.image}
              showPullRequests={false}
            />
          </div>
        </ContextMenuTrigger>

        {hasOpenedMenu && projectId && workspace && (
          <TaskCardContextMenuContent
            task={task}
            taskCardContext={{
              projectId,
              worskpaceId: workspace.id,
              workspaceSlug: workspace.slug,
            }}
            onDeleteClick={() => setIsDeleteTaskModalOpen(true)}
          />
        )}
      </ContextMenu>

      {isDeleteTaskModalOpen !== null && (
        <AlertDialog
          open={isDeleteTaskModalOpen}
          onOpenChange={setIsDeleteTaskModalOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("tasks:delete.title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("tasks:delete.description")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" size="sm" />}>
                {t("common:actions.cancel")}
              </AlertDialogClose>
              <AlertDialogClose
                render={
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteTask}
                  />
                }
              >
                {t("tasks:delete.action")}
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
});

export default BacklogTaskRow;
