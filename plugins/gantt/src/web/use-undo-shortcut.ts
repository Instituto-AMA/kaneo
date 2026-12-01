import { useT, useToast } from "@kaneo/plugin-sdk/web";
import { useEffect } from "react";
import { ganttHistory } from "./gantt-history.js";
import { isEditableTarget } from "./is-editable-target.js";

/**
 * Ctrl+Z (⌘Z) takes back the last date change made on the Gantt, and
 * Ctrl+Shift+Z or Ctrl+Y puts it again. Presses in a field or a dialog are
 * left to them.
 */
export function useUndoShortcut() {
  const t = useT();
  const toast = useToast();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      const key =
        event.code === "KeyZ" ? "z" : event.code === "KeyY" ? "y" : "";
      const direction =
        key === "z"
          ? event.shiftKey
            ? "redo"
            : "undo"
          : key === "y"
            ? "redo"
            : null;
      if (!direction) return;
      event.preventDefault();
      void ganttHistory[direction]().then((result) => {
        if (result.status === "done") {
          toast.success(
            t(direction === "undo" ? "datesUndone" : "datesRedone", {
              title: result.entry.label,
            }),
          );
        } else if (result.status === "failed") {
          toast.error(t(direction === "undo" ? "undoError" : "redoError"));
        }
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [t, toast]);
}
