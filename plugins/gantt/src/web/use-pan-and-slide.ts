import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { attachDragToPan } from "./attach-drag-to-pan.js";
import { slideWindow } from "./slide-window.js";
import type { GanttTimeline } from "./timeline.js";

/**
 * Lets the chart be grabbed and moved with the mouse, and slides the date
 * window when scrolling or panning comes within half a screen of an edge.
 * The scroll offset moves by the days slid so the bars stay under the cursor.
 */
export function usePanAndSlide(
  scrollRef: RefObject<HTMLDivElement | null>,
  timeline: GanttTimeline,
  pixelsPerDay: number,
  onShowDate: (date: Date) => void,
) {
  const pendingShiftRef = useRef(0);
  const slidingRef = useRef(false);
  const latest = useRef({ timeline, pixelsPerDay, onShowDate });
  latest.current = { timeline, pixelsPerDay, onShowDate };

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const detachPan = attachDragToPan(element);
    const onScroll = () => {
      const {
        timeline: current,
        pixelsPerDay: perDay,
        onShowDate: show,
      } = latest.current;
      if (slidingRef.current || perDay <= 0) return;
      const edge = element.clientWidth / 2;
      const direction =
        element.scrollLeft < edge && current.hasPrevious
          ? -1
          : element.scrollLeft + element.clientWidth >
                element.scrollWidth - edge && current.hasNext
            ? 1
            : 0;
      if (direction === 0) return;
      const { start, days } = slideWindow(current, direction);
      if (days === 0) return;
      slidingRef.current = true;
      // Days added on the left push the bars right; move the offset back.
      pendingShiftRef.current = -days * perDay;
      show(start);
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      detachPan();
      element.removeEventListener("scroll", onScroll);
    };
  }, [scrollRef]);

  // Runs once the slid window has rendered, before paint.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !slidingRef.current) return;
    element.scrollLeft += pendingShiftRef.current;
    pendingShiftRef.current = 0;
    slidingRef.current = false;
  }, [scrollRef, timeline.rangeStart]);
}
