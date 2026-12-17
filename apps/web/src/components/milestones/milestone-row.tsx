import {
  ChevronRightIcon,
  InfoIcon,
  Milestone as MilestoneIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MilestoneDates } from "@/components/milestones/milestone-dates";
import { MilestoneProgressBar } from "@/components/milestones/milestone-progress-bar";
import { MilestoneTaskList } from "@/components/milestones/milestone-task-list";
import { DragHandle } from "@/components/project/sortable/drag-handle";
import { useSortableRow } from "@/components/project/sortable/use-sortable-row";
import { RowActionsMenu } from "@/components/settings/row-actions-menu";
import { milestoneState } from "@/components/timeline/milestone-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { MilestoneWithProgress } from "@/types/milestone";
import type Task from "@/types/task";

type MilestoneRowProps = {
  milestone: MilestoneWithProgress;
  tasks: Task[];
  projectId: string;
  canManage: boolean;
  canCreateTask?: boolean;
  onOpenTask: (taskId: string) => void;
  onOpenDetails: () => void;
  onAddTask?: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const STATE_CLASS = {
  completed: "text-emerald-500",
  overdue: "text-red-500",
  open: "text-muted-foreground",
};

export function MilestoneRow({
  milestone,
  tasks,
  projectId,
  canManage,
  canCreateTask = false,
  onOpenTask,
  onOpenDetails,
  onAddTask,
  onEdit,
  onDelete,
}: MilestoneRowProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { rowRef, rowStyle, isDragging, handleProps } = useSortableRow(
    milestone.id,
    !canManage,
  );
  const state = milestoneState(milestone);

  return (
    <div
      ref={rowRef}
      style={rowStyle}
      className={cn(
        "group/row bg-card",
        isDragging && "relative z-10 shadow-sm",
      )}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <DragHandle
          label={t("tasks:milestones.reorder")}
          handleProps={handleProps}
          disabled={!canManage}
        />
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={
            expanded
              ? t("tasks:milestones.collapse")
              : t("tasks:milestones.expand")
          }
          onClick={() => setExpanded((current) => !current)}
          className="flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRightIcon
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-150 ease-out",
              expanded && "rotate-90",
            )}
          />
        </button>
        <MilestoneIcon
          aria-hidden="true"
          className={cn("mt-1 size-4 shrink-0", STATE_CLASS[state])}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenDetails}
              className="max-w-full truncate rounded-sm text-left text-sm font-medium outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {milestone.name}
            </button>
            <span className="shrink-0 text-xs text-muted-foreground">
              {t("tasks:milestones.taskCount", { count: tasks.length })}
            </span>
          </div>
          <MilestoneDates
            startDate={milestone.startDate}
            targetDate={milestone.targetDate}
            isOverdue={state === "overdue"}
          />
          <div className="pt-1 sm:hidden">
            <MilestoneProgressBar progress={milestone.progress} />
          </div>
        </div>
        <div className="hidden w-52 shrink-0 sm:block">
          <MilestoneProgressBar progress={milestone.progress} />
        </div>
        {canCreateTask && onAddTask ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onAddTask}
            title={t("tasks:milestones.addTask")}
            aria-label={t("tasks:milestones.addTask")}
            className="text-muted-foreground hover:text-foreground"
          >
            <PlusIcon aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
        <RowActionsMenu
          label={t("tasks:milestones.actions")}
          actions={[
            {
              id: "details",
              label: t("tasks:milestones.viewDetails"),
              icon: InfoIcon,
              onSelect: onOpenDetails,
            },
            ...(canCreateTask && onAddTask
              ? [
                  {
                    id: "add-task",
                    label: t("tasks:milestones.addTask"),
                    icon: PlusIcon,
                    onSelect: onAddTask,
                  },
                ]
              : []),
            ...(canManage
              ? [
                  {
                    id: "edit",
                    label: t("tasks:milestones.edit"),
                    icon: PencilIcon,
                    onSelect: onEdit,
                  },
                  {
                    id: "delete",
                    label: t("tasks:milestones.delete"),
                    icon: Trash2Icon,
                    onSelect: onDelete,
                    destructive: true,
                  },
                ]
              : []),
          ]}
        />
      </div>
      {expanded ? (
        <MilestoneTaskList
          tasks={tasks}
          projectId={projectId}
          onOpenTask={onOpenTask}
        />
      ) : null}
    </div>
  );
}
