import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { dragDates, type DragKind } from "@/components/timeline/drag-dates";
import {
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";

export type BarDragDates = { start: Date; end: Date };

type UseBarDragOptions = {
  range: TimelineRange;
  zoom: TimelineZoom;
  initial: { start: Date; end: Date };
  onCommit: (next: BarDragDates) => void | Promise<void>;
};

export type UseBarDragResult = {
  /** Dates shown during a gesture and its save; null otherwise. */
  preview: BarDragDates | null;
  beginDrag: (kind: DragKind, event: ReactPointerEvent<HTMLElement>) => void;
};

/**
 * Pointer drag for a timeline bar: `move` shifts the whole bar, `start` and
 * `end` resize one edge. The preview comes from `dragDates`, so the committed
 * dates are exactly the ones shown during the gesture.
 */
export function useBarDrag({
  range,
  zoom,
  initial,
  onCommit,
}: UseBarDragOptions): UseBarDragResult {
  const [preview, setPreview] = useState<BarDragDates | null>(null);
  const commitRef = useRef(onCommit);

  useEffect(() => {
    commitRef.current = onCommit;
  }, [onCommit]);

  const beginDrag = useCallback(
    (kind: DragKind, event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      if (range.days <= 0) return;

      event.preventDefault();
      event.stopPropagation();

      const element = event.currentTarget;
      const originX = event.clientX;
      const origin: BarDragDates = { start: initial.start, end: initial.end };
      const pixelsPerDay = PIXELS_PER_DAY[zoom];

      const datesAt = (clientX: number) =>
        dragDates(kind, origin, clientX - originX, pixelsPerDay);

      let cleanup = () => {};

      const onPointerMove = (moveEvent: PointerEvent) => {
        setPreview(datesAt(moveEvent.clientX));
      };

      const onPointerUp = (upEvent: PointerEvent) => {
        cleanup();
        const next = datesAt(upEvent.clientX);
        if (
          next.start.getTime() === origin.start.getTime() &&
          next.end.getTime() === origin.end.getTime()
        ) {
          setPreview(null);
          return;
        }
        // Keep the dropped dates on screen until the save settles, so the bar
        // does not jump back to its old dates while the request runs.
        setPreview(next);
        void Promise.resolve(commitRef.current(next)).finally(() =>
          setPreview(null),
        );
      };

      const onPointerCancel = () => {
        cleanup();
        setPreview(null);
      };

      const onKeyDown = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key !== "Escape") return;
        keyEvent.preventDefault();
        cleanup();
        setPreview(null);
      };

      cleanup = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("keydown", onKeyDown);
        try {
          element.releasePointerCapture(event.pointerId);
        } catch {
          // The pointer was already released.
        }
      };

      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Capture is best effort: the window listeners keep the gesture alive.
      }

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
      window.addEventListener("keydown", onKeyDown);
    },
    [initial, range.days, zoom],
  );

  return { preview, beginDrag };
}
