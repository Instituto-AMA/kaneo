import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { extendRange, GROW_DAYS } from "./extend-range";
import {
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";

/**
 * Lets the timeline run past its data: when scrolling or panning comes within
 * one screen of an edge, a block of days is added on that side. Days added
 * on the left shift everything right, so the scroll offset moves by the same
 * amount and nothing on screen jumps. Changing the zoom starts over.
 */
export function useGrowingRange(
  scrollRef: RefObject<HTMLElement | null>,
  base: TimelineRange,
  zoom: TimelineZoom,
  enabled = true,
): TimelineRange {
  const [extra, setExtra] = useState({ before: 0, after: 0, zoom });
  const pendingShiftRef = useRef(0);

  const current = extra.zoom === zoom ? extra : { before: 0, after: 0, zoom };
  const range = extendRange(base, current.before, current.after);

  const grow = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const edge = element.clientWidth;
    const chunk = GROW_DAYS[zoom];
    const nearStart = element.scrollLeft < edge;
    const nearEnd =
      element.scrollLeft + element.clientWidth > element.scrollWidth - edge;
    if (!nearStart && !nearEnd) return;
    if (nearStart) pendingShiftRef.current += chunk * PIXELS_PER_DAY[zoom];
    setExtra((previous) => {
      const from =
        previous.zoom === zoom ? previous : { before: 0, after: 0, zoom };
      return {
        zoom,
        before: from.before + (nearStart ? chunk : 0),
        after: from.after + (nearEnd ? chunk : 0),
      };
    });
  }, [scrollRef, zoom]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element || !enabled) return;
    element.addEventListener("scroll", grow, { passive: true });
    return () => element.removeEventListener("scroll", grow);
  }, [scrollRef, enabled, grow]);

  // Runs after the wider track renders, before paint.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || pendingShiftRef.current === 0) return;
    element.scrollLeft += pendingShiftRef.current;
    pendingShiftRef.current = 0;
  });

  return range;
}
