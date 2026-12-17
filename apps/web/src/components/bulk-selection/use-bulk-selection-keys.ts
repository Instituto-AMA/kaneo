import { useEffect } from "react";
import { isEditableTarget } from "@/lib/shortcuts/registry";

const POPUP =
  "[role='dialog'], [role='alertdialog'], [role='menu'], [role='listbox']";

export function isInsidePopup(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(POPUP));
}

type Selection = {
  hasSelection: boolean;
  selectAll: () => void;
  clearSelection: () => void;
  canSelectAll?: boolean;
};

export function useBulkSelectionKeys({
  hasSelection,
  selectAll,
  clearSelection,
  canSelectAll = true,
}: Selection) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        canSelectAll &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "a"
      ) {
        if (
          event.defaultPrevented ||
          isEditableTarget(target) ||
          isInsidePopup(target)
        ) {
          return;
        }
        event.preventDefault();
        selectAll();
      }

      if (event.key === "Escape") {
        if (!hasSelection) return;
        if (event.defaultPrevented || isInsidePopup(target)) return;
        event.preventDefault();
        clearSelection();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [canSelectAll, hasSelection, selectAll, clearSelection]);
}
