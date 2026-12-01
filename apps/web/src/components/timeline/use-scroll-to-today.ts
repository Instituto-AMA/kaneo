import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import { dateToX, type TimelineRange, type TimelineZoom } from "./timeline-scale";

export function useScrollToToday(
  scrollRef: RefObject<HTMLElement | null>,
  range: TimelineRange,
  zoom: TimelineZoom,
) {
  const didScrollRef = useRef(false);

  const scrollToToday = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }

    const left = Math.max(
      0,
      dateToX(new Date(), range, zoom) - el.clientWidth / 3,
    );
    el.scrollTo({ left, behavior: "smooth" });
  }, [scrollRef, range, zoom]);

  useLayoutEffect(() => {
    if (didScrollRef.current) {
      return;
    }
    didScrollRef.current = true;
    scrollToToday();
  }, [scrollToToday]);

  return scrollToToday;
}
