import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import {
  dateToX,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";

export function useScrollToToday(
  scrollRef: RefObject<HTMLElement | null>,
  range: TimelineRange,
  zoom: TimelineZoom,
) {
  const didScrollRef = useRef(false);

  const scrollToToday = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      return false;
    }

    const left = Math.max(
      0,
      dateToX(new Date(), range, zoom) - el.clientWidth / 3,
    );
    // Instant, not smooth: the timeline may grow at an edge while it
    // scrolls, and moving scrollLeft then would cut a smooth scroll short.
    el.scrollTo({ left });
    return true;
  }, [scrollRef, range, zoom]);

  useLayoutEffect(() => {
    // The track mounts after data loads; only the first real scroll counts.
    if (didScrollRef.current) {
      return;
    }
    didScrollRef.current = scrollToToday();
  }, [scrollToToday]);

  return scrollToToday;
}
