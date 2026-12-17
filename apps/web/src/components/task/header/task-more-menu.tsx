import type { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import {
  ArchiveIcon,
  CopyIcon,
  CopyPlusIcon,
  Ellipsis,
  FileTextIcon,
  GitBranchIcon,
  HashIcon,
  InboxIcon,
  LinkIcon,
  Maximize2Icon,
  Trash2Icon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { ShortcutKeys } from "@/components/shortcuts/shortcut-keys";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@/components/ui/menu";
import { useDuplicateTask } from "@/hooks/mutations/task/use-duplicate-task";
import { useUpdateTaskStatus } from "@/hooks/mutations/task/use-update-task-status";
import useGetTask from "@/hooks/queries/task/use-get-task";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type { useTaskCopyActions } from "./use-task-copy-actions";

type TaskMoreMenuProps = {
  taskId: string;
  actions: ReturnType<typeof useTaskCopyActions>;
  deleteHandle: AlertDialogPrimitive.Handle<unknown>;
  onOpenFullPage?: () => void;
};

export function TaskMoreMenu({
  taskId,
  actions,
  deleteHandle,
  onOpenFullPage,
}: TaskMoreMenuProps) {
  const { t } = useTranslation();
  const { data: task } = useGetTask(taskId);
  const { mutateAsync: updateTaskStatus } = useUpdateTaskStatus();
  const { mutateAsync: duplicateTask } = useDuplicateTask();
  const { canCreateTasks, canUpdateTasks, canDeleteTasks } =
    useWorkspacePermission();

  const canMoveToBacklog =
    Boolean(task) && canUpdateTasks() && task?.status !== "planned";
  const canArchive =
    Boolean(task) && canUpdateTasks() && task?.status !== "archived";
  const canDuplicate = Boolean(task) && canCreateTasks();
  const hasWorkflowActions = canMoveToBacklog || canArchive || canDuplicate;

  const handleStatusChange = async (nextStatus: "planned" | "archived") => {
    if (!task) return;
    try {
      await updateTaskStatus({ ...task, status: nextStatus });
      toast.success(
        nextStatus === "planned"
          ? t("tasks:actions.moveToBacklogSuccess")
          : t("tasks:actions.archiveSuccess"),
      );
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:popover.status.updateError")));
    }
  };

  const handleDuplicate = async () => {
    if (!task) return;
    try {
      await duplicateTask({
        taskId: task.id,
        title: t("tasks:duplicate.titleSuffix", { title: task.title }),
      });
      toast.success(t("tasks:actions.duplicateSuccess"));
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:actions.duplicateError")));
    }
  };

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("tasks:bulk.moreActions")}
            className="text-muted-foreground hover:text-foreground data-popup-open:bg-accent [&_svg]:size-[15px]"
          />
        }
      >
        <Ellipsis />
      </MenuTrigger>
      <MenuPopup align="end" className="min-w-56">
        {onOpenFullPage && (
          <MenuItem onClick={onOpenFullPage} className="sm:hidden">
            <Maximize2Icon />
            {t("tasks:detail.openInFullPage")}
          </MenuItem>
        )}
        <MenuItem onClick={actions.copyLink} className="sm:hidden">
          <LinkIcon />
          {t("tasks:properties.copyTaskLink")}
        </MenuItem>
        <MenuItem onClick={actions.copyBranch} className="sm:hidden">
          <GitBranchIcon />
          {t("tasks:properties.copyTaskBranch")}
        </MenuItem>
        <MenuItem onClick={actions.copyId}>
          <HashIcon />
          {t("navigation:shortcuts.items.copyTaskId")}
          <MenuShortcut>
            <ShortcutKeys id="copyTaskId" tone="muted" />
          </MenuShortcut>
        </MenuItem>
        <MenuItem onClick={actions.copyTitle}>
          <CopyIcon />
          {t("navigation:shortcuts.items.copyTaskTitle")}
          <MenuShortcut>
            <ShortcutKeys id="copyTaskTitle" tone="muted" />
          </MenuShortcut>
        </MenuItem>
        <MenuItem onClick={actions.copyMarkdown}>
          <FileTextIcon />
          {t("navigation:shortcuts.items.copyAsMarkdown")}
          <MenuShortcut>
            <ShortcutKeys id="copyAsMarkdown" tone="muted" />
          </MenuShortcut>
        </MenuItem>
        {hasWorkflowActions && (
          <>
            <MenuSeparator />
            {canMoveToBacklog && (
              <MenuItem onClick={() => void handleStatusChange("planned")}>
                <InboxIcon />
                {t("tasks:bulk.moveToBacklog")}
              </MenuItem>
            )}
            {canArchive && (
              <MenuItem onClick={() => void handleStatusChange("archived")}>
                <ArchiveIcon />
                {t("tasks:actions.archive")}
              </MenuItem>
            )}
            {canDuplicate && (
              <MenuItem onClick={() => void handleDuplicate()}>
                <CopyPlusIcon />
                {t("tasks:actions.duplicate")}
              </MenuItem>
            )}
          </>
        )}
        {canDeleteTasks() && (
          <>
            <MenuSeparator />
            <MenuItem
              variant="destructive"
              onClick={() => deleteHandle.open(null)}
            >
              <Trash2Icon />
              {t("tasks:delete.action")}
              <MenuShortcut>
                <ShortcutKeys id="deleteTask" tone="muted" />
              </MenuShortcut>
            </MenuItem>
          </>
        )}
      </MenuPopup>
    </Menu>
  );
}
