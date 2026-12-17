import { useTranslation } from "react-i18next";
import { MilestoneTaskRow } from "@/components/milestones/milestone-task-row";
import type Task from "@/types/task";

type MilestoneTaskListProps = {
  tasks: Task[];
  projectId: string;
  onOpenTask: (taskId: string) => void;
  emptyMessage?: string;
};

export function MilestoneTaskList({
  tasks,
  projectId,
  onOpenTask,
  emptyMessage,
}: MilestoneTaskListProps) {
  const { t } = useTranslation();

  if (tasks.length === 0) {
    return (
      <p className="px-3 py-3 text-xs text-muted-foreground">
        {emptyMessage ?? t("tasks:milestones.noTasks")}
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/50 border-t border-border/50">
      {tasks.map((task) => (
        <MilestoneTaskRow
          key={task.id}
          task={task}
          projectId={projectId}
          onOpenTask={onOpenTask}
        />
      ))}
    </div>
  );
}
