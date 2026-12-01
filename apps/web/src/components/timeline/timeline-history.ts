import type { TFunction } from "i18next";
import { toast } from "@/lib/toast";
import { createHistory } from "@/lib/undo-history";

/**
 * Changes made by hand on the milestone timeline and the roadmap (dragging
 * a bar, linking or unlinking milestones), so Ctrl+Z can take them back.
 * Shared by both views, since they edit the same milestones and tasks.
 */
export const timelineHistory = createHistory();

/** Undoes or redoes the last timeline change and says what happened. */
export async function stepTimelineHistory(
  direction: "undo" | "redo",
  t: TFunction,
): Promise<void> {
  const result = await timelineHistory[direction]();
  if (result.status === "done") {
    const action = result.entry.label;
    if (direction === "undo") {
      toast.success(t("tasks:milestones.history.undone", { action }), {
        action: {
          label: t("tasks:milestones.history.redo"),
          onClick: () => void stepTimelineHistory("redo", t),
        },
      });
    } else {
      toast.success(t("tasks:milestones.history.redone", { action }));
    }
  } else if (result.status === "failed") {
    toast.error(
      t(
        direction === "undo"
          ? "tasks:milestones.history.undoFailed"
          : "tasks:milestones.history.redoFailed",
        { action: result.entry.label },
      ),
    );
  }
}

/** The "Undo" button offered on the message that confirms a change. */
export const undoAction = (t: TFunction) => ({
  label: t("tasks:milestones.history.undo"),
  onClick: () => void stepTimelineHistory("undo", t),
});
