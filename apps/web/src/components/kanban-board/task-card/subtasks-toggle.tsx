import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { SubtaskProgressGlyph } from "@/components/task-chips/subtask-progress-glyph";
import { taskChipClass } from "@/components/task-chips/task-chip-class";
import { cn } from "@/lib/cn";
import { useBoardSubtasksStore } from "@/store/board-subtasks";
import type Task from "@/types/task";

/** Folds and unfolds a card's subtasks. Opening one card closes the other. */
export function SubtasksToggle({ task }: { task: Task }) {
  const { t } = useTranslation();
  const expanded = useBoardSubtasksStore(
    (state) => state.expandedTaskId === task.id,
  );
  const toggleExpanded = useBoardSubtasksStore((state) => state.toggleExpanded);
  const counts = task.subtaskCounts;
  if (!counts?.total) return null;

  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={t("tasks:subtasks.progress", {
        completed: counts.completed,
        total: counts.total,
      })}
      className={cn(taskChipClass, "tabular-nums")}
      {...stopCardEvents}
      onClick={(event) => {
        event.stopPropagation();
        toggleExpanded(task.id);
      }}
    >
      <ChevronRight
        aria-hidden="true"
        className={cn(
          "transition-transform duration-150 ease-out motion-reduce:transition-none",
          expanded && "rotate-90",
        )}
      />
      <SubtaskProgressGlyph completed={counts.completed} total={counts.total} />
      {counts.completed}/{counts.total}
    </button>
  );
}
