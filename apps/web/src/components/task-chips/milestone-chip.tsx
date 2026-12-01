import { Milestone } from "lucide-react";
import TaskMilestonePopover from "@/components/task/task-milestone-popover";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import type Task from "@/types/task";
import { stopCardEvents } from "./stop-card-events";
import { taskChipClass } from "./task-chip-class";

type MilestoneChipProps = {
  task: Task;
};

// Cards without a milestone skip the milestones query entirely.
export function MilestoneChip({ task }: MilestoneChipProps) {
  if (!task.milestoneId) return null;
  return <AssignedMilestoneChip task={task} milestoneId={task.milestoneId} />;
}

function AssignedMilestoneChip({
  task,
  milestoneId,
}: MilestoneChipProps & { milestoneId: string }) {
  const { data: milestones } = useGetMilestones(task.projectId);
  const milestone = milestones?.find((m) => m.id === milestoneId);
  if (!milestone) return null;

  return (
    <TaskMilestonePopover task={task}>
      <button
        type="button"
        title={milestone.name}
        className={taskChipClass}
        {...stopCardEvents}
      >
        <Milestone className="text-chip-icon" />
        <span className="max-w-32 truncate">{milestone.name}</span>
      </button>
    </TaskMilestonePopover>
  );
}
