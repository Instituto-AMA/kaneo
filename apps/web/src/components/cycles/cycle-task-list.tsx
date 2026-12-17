import { useTranslation } from "react-i18next";
import { MilestoneTaskList } from "@/components/milestones/milestone-task-list";
import { getColumnIcon } from "@/lib/column";
import { getStatusLabel } from "@/lib/i18n/domain";
import type { CycleOutcomeTask, CycleWithProgress } from "@/types/cycle";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";

type CycleTaskListProps = {
  cycle: CycleWithProgress;
  board: ProjectWithTasks | undefined;
  outcomes: CycleOutcomeTask[];
  onOpenTask: (taskId: string) => void;
};

function outcomeToTask(outcome: CycleOutcomeTask, projectId: string): Task {
  return {
    id: outcome.taskId,
    title: outcome.title,
    number: outcome.number,
    description: null,
    status: outcome.status,
    priority: outcome.priority,
    milestoneId: outcome.milestoneId,
    cycleId: null,
    estimate: outcome.points,
    startDate: null,
    dueDate: null,
    position: 0,
    createdAt: "",
    userId: outcome.assigneeId,
    assigneeId: outcome.assigneeId,
    assigneeName: outcome.assigneeName,
    assigneeImage: outcome.assigneeImage ?? undefined,
    projectId,
  };
}

export function CycleTaskList({
  cycle,
  board,
  outcomes,
  onOpenTask,
}: CycleTaskListProps) {
  const { t } = useTranslation();

  if (cycle.status === "closed") {
    const carried = outcomes
      .filter((item) => item.outcome === "carried_over")
      .map((item) => outcomeToTask(item, cycle.projectId));
    const completed = outcomes
      .filter((item) => item.outcome === "completed")
      .map((item) => outcomeToTask(item, cycle.projectId));
    const canceled = outcomes
      .filter((item) => item.outcome === "canceled")
      .map((item) => outcomeToTask(item, cycle.projectId));

    if (outcomes.length === 0) {
      return (
        <section className="border-border/70 border-t py-4">
          <p className="text-muted-foreground text-xs">
            {t("tasks:cycles.noTasks")}
          </p>
        </section>
      );
    }

    const groups = [
      {
        key: "carried_over",
        label: t("tasks:cycles.outcomeGroups.carriedOver"),
        tasks: carried,
      },
      {
        key: "completed",
        label: t("tasks:cycles.outcomeGroups.completed"),
        tasks: completed,
      },
      {
        key: "canceled",
        label: t("tasks:cycles.outcomeGroups.canceled"),
        tasks: canceled,
      },
    ].filter((g) => g.tasks.length > 0);

    return (
      <section className="flex flex-col gap-4 border-border/70 border-t py-4">
        {groups.map((group) => (
          <div
            key={group.key}
            className="overflow-hidden rounded-lg border border-border/70"
          >
            <div className="flex items-center justify-between bg-muted/30 px-3 py-2 font-medium text-xs">
              <span>{group.label}</span>
              <span className="text-muted-foreground tabular-nums">
                {group.tasks.length}
              </span>
            </div>
            <MilestoneTaskList
              tasks={group.tasks}
              projectId={cycle.projectId}
              onOpenTask={onOpenTask}
              emptyMessage={t("tasks:cycles.noTasks")}
            />
          </div>
        ))}
      </section>
    );
  }

  const columns = board?.columns ?? [];
  const columnGroups = columns
    .map((column) => ({
      key: column.slug,
      label: column.name,
      icon: getColumnIcon(column.slug, column.isFinal, column.icon),
      tasks: column.tasks.filter((task) => task.cycleId === cycle.id),
    }))
    .filter((group) => group.tasks.length > 0);

  const plannedTasks = (board?.plannedTasks ?? []).filter(
    (task) => task.cycleId === cycle.id,
  );
  if (plannedTasks.length > 0) {
    columnGroups.push({
      key: "planned",
      label: getStatusLabel("planned"),
      icon: getColumnIcon("planned", false, null),
      tasks: plannedTasks,
    });
  }

  return (
    <section className="flex flex-col gap-3 border-border/70 border-t py-4">
      <h2 className="font-medium text-[13px] text-foreground">
        {t("tasks:title")}
      </h2>
      {columnGroups.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("tasks:cycles.noTasks")}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {columnGroups.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-lg border border-border/70"
            >
              <div className="flex items-center gap-2 bg-muted/30 px-3 py-2 font-medium text-xs [&_svg]:size-3.5">
                {group.icon}
                <span className="flex-1 truncate">{group.label}</span>
                <span className="text-muted-foreground tabular-nums">
                  {group.tasks.length}
                </span>
              </div>
              <MilestoneTaskList
                tasks={group.tasks}
                projectId={cycle.projectId}
                onOpenTask={onOpenTask}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
