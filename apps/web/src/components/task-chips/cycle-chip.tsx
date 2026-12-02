import { IterationCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatCycleTitle } from "@/components/cycles/cycle-format";
import TaskCyclePopover from "@/components/task/task-cycle-popover";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import type Task from "@/types/task";
import { stopCardEvents } from "./stop-card-events";
import { taskChipClass } from "./task-chip-class";

type CycleChipProps = {
  task: Task;
};

export function CycleChip({ task }: CycleChipProps) {
  if (!task.cycleId) return null;
  return <AssignedCycleChip task={task} cycleId={task.cycleId} />;
}

function AssignedCycleChip({
  task,
  cycleId,
}: CycleChipProps & { cycleId: string }) {
  const { t } = useTranslation();
  const { data } = useGetProjectCycles(task.projectId);
  const cycle = data?.cycles.find((c) => c.id === cycleId);
  if (!cycle) return null;

  const title = formatCycleTitle(cycle, (num) =>
    t("tasks:cycles.numberedTitle", { number: num }),
  );

  return (
    <TaskCyclePopover task={task}>
      <button
        type="button"
        title={title}
        className={taskChipClass}
        {...stopCardEvents}
      >
        <IterationCw className="text-chip-icon" />
        <span className="max-w-28 truncate">{title}</span>
      </button>
    </TaskCyclePopover>
  );
}
