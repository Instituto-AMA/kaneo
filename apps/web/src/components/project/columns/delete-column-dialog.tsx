import {
  AlertTriangle,
  ArrowRightLeft,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProjectColumn } from "@/components/project/columns/types";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { getColumnIcon } from "@/lib/column";

const DELETE_TOGETHER_VALUE = "__delete_tasks__";

type DeleteColumnDialogProps = {
  column: ProjectColumn | null;
  otherColumns: ProjectColumn[];
  tasksInColumn: { id: string; title: string; number: number | null }[];
  projectSlug?: string;
  pending: boolean;
  canDeleteTasks?: boolean;
  canMoveTasks?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (options: {
    deleteTasks?: boolean;
    moveToColumnId?: string;
  }) => void;
  onReviewOnBoard?: () => void;
};

export function DeleteColumnDialog({
  column,
  otherColumns,
  tasksInColumn,
  projectSlug,
  pending,
  canDeleteTasks = true,
  canMoveTasks = true,
  onOpenChange,
  onConfirm,
  onReviewOnBoard,
}: DeleteColumnDialogProps) {
  const { t } = useTranslation();
  const handlingId = useId();
  const [selectedAction, setSelectedAction] = useState<string>(
    DELETE_TOGETHER_VALUE,
  );

  const taskCount = tasksInColumn.length;
  const hasTasks = taskCount > 0;
  const availableTargets = useMemo(
    () => (canMoveTasks ? otherColumns : []),
    [canMoveTasks, otherColumns],
  );

  useEffect(() => {
    if (!column) return;
    if (hasTasks && !canDeleteTasks && availableTargets.length > 0) {
      setSelectedAction(availableTargets[0].id);
    } else {
      setSelectedAction(DELETE_TOGETHER_VALUE);
    }
  }, [column, hasTasks, canDeleteTasks, availableTargets]);

  const isMoving =
    hasTasks &&
    selectedAction !== DELETE_TOGETHER_VALUE &&
    availableTargets.some((candidate) => candidate.id === selectedAction);
  const selectedTarget = isMoving
    ? availableTargets.find((candidate) => candidate.id === selectedAction)
    : undefined;

  const confirmDisabled = hasTasks && !isMoving && !canDeleteTasks;

  const confirmLabel = !hasTasks
    ? t("settings:columnEditor.deleteConfirm")
    : isMoving
      ? t("settings:columnEditor.moveAndDeleteConfirm")
      : t("settings:columnEditor.deleteWithTasksConfirm", { count: taskCount });

  return (
    <ConfirmDialog
      open={column !== null}
      onOpenChange={onOpenChange}
      title={t("settings:columnEditor.deleteTitle", {
        name: column?.name ?? "",
      })}
      description={
        hasTasks ? undefined : t("settings:columnEditor.deleteDescription")
      }
      confirmLabel={confirmLabel}
      pendingLabel={t("common:actions.deleting")}
      pending={pending}
      destructive={!isMoving}
      confirmDisabled={confirmDisabled}
      onConfirm={() => {
        if (!hasTasks) {
          onConfirm({});
          return;
        }
        if (isMoving && selectedTarget) {
          onConfirm({ moveToColumnId: selectedTarget.id });
          return;
        }
        onConfirm({ deleteTasks: true });
      }}
    >
      {hasTasks && (
        <div className="flex flex-col gap-3.5 pt-1">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/8 p-3 text-xs leading-relaxed text-foreground"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1 space-y-2">
              <p>
                {t("settings:columnEditor.deleteWithTasksWarning", {
                  count: taskCount,
                })}
              </p>
              <ul className="space-y-1 border-t border-destructive/15 pt-2 text-[11px] text-muted-foreground">
                {tasksInColumn.slice(0, 4).map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center gap-1.5 truncate"
                  >
                    <span className="size-1 shrink-0 rounded-full bg-destructive/70" />
                    {projectSlug && task.number != null && (
                      <span className="shrink-0 font-mono text-[10px]">
                        {projectSlug}-{task.number}
                      </span>
                    )}
                    <span className="truncate text-foreground/85">
                      {task.title}
                    </span>
                  </li>
                ))}
                {taskCount > 4 && (
                  <li className="pl-2.5 text-[11px] text-muted-foreground">
                    {t("tasks:calendar.moreTasks", { count: taskCount - 4 })}
                  </li>
                )}
              </ul>
            </div>
          </div>

          {availableTargets.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor={handlingId}
                className="block text-xs font-medium text-muted-foreground"
              >
                {t("settings:columnEditor.deleteTaskHandlingLabel")}
              </label>
              <Select
                value={selectedAction}
                onValueChange={(next) => {
                  if (next) setSelectedAction(next);
                }}
              >
                <SelectTrigger
                  id={handlingId}
                  size="sm"
                  className="w-full text-xs"
                >
                  <SelectValue>
                    {isMoving && selectedTarget ? (
                      <span className="flex items-center gap-2 truncate">
                        <ArrowRightLeft className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">
                          {t("settings:columnEditor.moveTasksToOption", {
                            name: selectedTarget.name,
                          })}
                        </span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 truncate text-destructive">
                        <Trash2 className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {t("settings:columnEditor.deleteTasksOption", {
                            count: taskCount,
                          })}
                        </span>
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectPopup>
                  {canDeleteTasks && (
                    <SelectItem value={DELETE_TOGETHER_VALUE}>
                      <span className="flex items-center gap-2 text-destructive">
                        <Trash2 className="size-3.5 shrink-0" />
                        <span>
                          {t("settings:columnEditor.deleteTasksOption", {
                            count: taskCount,
                          })}
                        </span>
                      </span>
                    </SelectItem>
                  )}
                  {availableTargets.map((target) => (
                    <SelectItem key={target.id} value={target.id}>
                      <span
                        className={cn(
                          "flex items-center gap-2 [&_svg]:size-3.5",
                        )}
                      >
                        {getColumnIcon(
                          target.slug,
                          target.isFinal,
                          target.icon,
                        )}
                        <span className="truncate">
                          {t("settings:columnEditor.moveTasksToOption", {
                            name: target.name,
                          })}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </div>
          )}

          {onReviewOnBoard && (
            <div className="flex justify-start">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={onReviewOnBoard}
                className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="size-3.5" />
                {t("settings:columnEditor.reviewOnBoard")}
              </Button>
            </div>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}
