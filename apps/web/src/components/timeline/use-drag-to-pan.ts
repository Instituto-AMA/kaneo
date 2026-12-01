import { type RefObject, useEffect } from "react";
import { attachDragToPan } from "./attach-drag-to-pan";

/**
 * Makes the element behind `ref` grabbable: a mouse drag on its empty area
 * pans the timeline. Pass `enabled` false while the element is not mounted
 * yet, so the listener attaches once it appears.
 */
export function useDragToPan(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    return attachDragToPan(element);
  }, [ref, enabled]);
}
