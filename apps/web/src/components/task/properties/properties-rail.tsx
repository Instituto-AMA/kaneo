import {
  Calendar,
  CalendarDays,
  IterationCw,
  Milestone,
  Triangle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatCycleTitle } from "@/components/cycles/cycle-format";
import icons from "@/constants/project-icons";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { getColumnIcon } from "@/lib/column";
import { cn } from "@/lib/cn";
import { formatDateShort } from "@/lib/format";
import { getPriorityLabel } from "@/lib/i18n/domain";
import { getPriorityIcon } from "@/lib/priority";
import { TaskCustomFieldRows } from "../custom-fields/task-custom-field-rows";
import TaskAssigneePopover from "../task-assignee-popover";
import TaskCyclePopover from "../task-cycle-popover";
import TaskDueDatePopover from "../task-due-date-popover";
import TaskEstimatePopover from "../task-estimate-popover";
import TaskLabelsPopover from "../task-labels-popover";
import TaskMilestonePopover from "../task-milestone-popover";
import TaskMovePopover from "../task-move-popover";
import TaskPriorityPopover from "../task-priority-popover";
import { TaskRecurrenceBadge } from "../task-recurrence-badge";
import TaskStartDatePopover from "../task-start-date-popover";
import TaskStatusPopover from "../task-status-popover";
import { AssigneeAvatar } from "./assignee-avatar";
import { dueDateTextClass } from "./due-date-text-class";
import { LabelsValue } from "./labels-value";
import { PropertyRow } from "./property-row";
import { PropertyValue } from "./property-value";
import { useTaskProperties } from "./use-task-properties";

type PropertiesRailProps = {
  taskId: string;
  projectId: string;
  workspaceId: string;
  className?: string;
};

export function PropertiesRail({
  taskId,
  projectId,
  workspaceId,
  className,
}: PropertiesRailProps) {
  const { t } = useTranslation();
  const { task, project, labels, status, assignee, dueStatus, canMoveTask } =
    useTaskProperties(taskId, projectId, workspaceId);
  const { data: milestones = [] } = useGetMilestones(projectId);
  const { data: cycleData } = useGetProjectCycles(projectId);

  if (!task) return null;

  const milestoneName = task.milestoneId
    ? milestones.find((m) => m.id === task.milestoneId)?.name
    : undefined;

  const assignedCycle = task.cycleId
    ? cycleData?.cycles.find((c) => c.id === task.cycleId)
    : undefined;
  const cycleName = assignedCycle
    ? formatCycleTitle(assignedCycle, (num) =>
        t("tasks:cycles.numberedTitle", { number: num }),
      )
    : undefined;
  const hasEstimate = task.estimate !== null && task.estimate !== undefined;

  const ProjectIcon =
    icons[project?.icon as keyof typeof icons] || icons.Layout;
  const projectValue = (
    <>
      <ProjectIcon className="text-muted-foreground" />
      <span className="truncate">{project?.name}</span>
    </>
  );

  return (
    <aside
      aria-label={t("tasks:properties.title")}
      className={cn("flex flex-col gap-4 px-3 pt-4 pb-6", className)}
    >
      <div className="flex flex-col gap-0.5">
        <PropertyRow label={t("tasks:status.label")}>
          <TaskStatusPopover task={task}>
            <PropertyValue data-task-action="status" shortcutId="changeStatus">
              {getColumnIcon(task.status ?? "", status.isFinal, status.icon)}
              <span className="truncate">{status.label}</span>
            </PropertyValue>
          </TaskStatusPopover>
        </PropertyRow>

        <PropertyRow label={t("tasks:priority.label")}>
          <TaskPriorityPopover task={task}>
            <PropertyValue
              data-task-action="priority"
              shortcutId="changePriority"
            >
              {getPriorityIcon(task.priority ?? "")}
              <span className="truncate">
                {getPriorityLabel(task.priority ?? "")}
              </span>
            </PropertyValue>
          </TaskPriorityPopover>
        </PropertyRow>

        <PropertyRow label={t("tasks:milestones.label")}>
          <TaskMilestonePopover task={task}>
            <PropertyValue data-task-action="milestone">
              <Milestone className="size-4 text-muted-foreground" />
              <span
                className={cn(
                  "truncate",
                  !milestoneName && "text-muted-foreground",
                )}
              >
                {milestoneName ?? t("tasks:milestones.noMilestone")}
              </span>
            </PropertyValue>
          </TaskMilestonePopover>
        </PropertyRow>

        {(cycleData?.settings.enabled || Boolean(task.cycleId)) && (
          <PropertyRow label={t("tasks:cycles.label")}>
            <TaskCyclePopover task={task}>
              <PropertyValue data-task-action="cycle" shortcutId="setCycle">
                <IterationCw className="size-4 text-muted-foreground" />
                <span
                  className={cn(
                    "truncate",
                    !cycleName && "text-muted-foreground",
                  )}
                >
                  {cycleName ?? t("tasks:cycles.noCycle")}
                </span>
              </PropertyValue>
            </TaskCyclePopover>
          </PropertyRow>
        )}

        <PropertyRow label={t("tasks:estimate.label")}>
          <TaskEstimatePopover task={task}>
            <PropertyValue data-task-action="estimate" shortcutId="setEstimate">
              <Triangle className="size-4 text-muted-foreground" />
              <span
                className={cn(
                  "truncate tabular-nums",
                  !hasEstimate && "text-muted-foreground",
                )}
              >
                {hasEstimate
                  ? t("tasks:estimate.pointsCount", { count: task.estimate })
                  : t("tasks:estimate.noEstimate")}
              </span>
            </PropertyValue>
          </TaskEstimatePopover>
        </PropertyRow>

        <PropertyRow label={t("tasks:assignee.label")}>
          <TaskAssigneePopover task={task} workspaceId={workspaceId}>
            <PropertyValue data-task-action="assignee" shortcutId="assignTask">
              <AssigneeAvatar
                name={assignee?.user?.name || task.assigneeName}
                image={assignee?.user?.image}
                assigned={Boolean(task.userId)}
              />
              <span
                className={cn(
                  "truncate",
                  !task.userId && "text-muted-foreground",
                )}
              >
                {assignee?.user?.name ||
                  task.assigneeName ||
                  t("tasks:popover.assignee.unassigned")}
              </span>
            </PropertyValue>
          </TaskAssigneePopover>
        </PropertyRow>

        <PropertyRow label={t("tasks:properties.labels")} align="start">
          <TaskLabelsPopover task={task} workspaceId={workspaceId}>
            <PropertyValue
              data-task-action="labels"
              shortcutId="changeLabels"
              className="h-auto min-h-7.5 py-1.25"
            >
              <LabelsValue labels={labels} />
            </PropertyValue>
          </TaskLabelsPopover>
        </PropertyRow>

        <PropertyRow label={t("tasks:properties.dates")} align="start">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <TaskStartDatePopover task={task}>
              <PropertyValue className="flex-none">
                <CalendarDays className="text-muted-foreground" />
                <span
                  className={cn(
                    "truncate",
                    !task.startDate && "text-muted-foreground",
                  )}
                >
                  {task.startDate
                    ? formatDateShort(task.startDate)
                    : t("tasks:properties.start")}
                </span>
              </PropertyValue>
            </TaskStartDatePopover>
            <TaskDueDatePopover task={task}>
              <PropertyValue
                data-task-action="dueDate"
                className={cn("flex-none", dueDateTextClass[dueStatus])}
              >
                <Calendar
                  className={cn(!task.dueDate && "text-muted-foreground")}
                />
                <span
                  className={cn(
                    "truncate",
                    !task.dueDate && "text-muted-foreground",
                  )}
                >
                  {task.dueDate
                    ? formatDateShort(task.dueDate)
                    : t("tasks:dueDate.label")}
                </span>
                <TaskRecurrenceBadge task={task} asText />
              </PropertyValue>
            </TaskDueDatePopover>
          </div>
        </PropertyRow>

        <PropertyRow label={t("tasks:properties.project")}>
          {canMoveTask ? (
            <TaskMovePopover task={task} workspaceId={workspaceId}>
              <PropertyValue data-task-action="move" shortcutId="moveToProject">
                {projectValue}
              </PropertyValue>
            </TaskMovePopover>
          ) : (
            <div className="flex h-7.5 min-w-0 items-center gap-2 px-2 font-medium text-[13px] text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
              {projectValue}
            </div>
          )}
        </PropertyRow>
      </div>

      <TaskCustomFieldRows taskId={taskId} projectId={projectId} />
    </aside>
  );
}
