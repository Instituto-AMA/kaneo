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
    el.scrollTo({ left, behavior: "smooth" });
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
