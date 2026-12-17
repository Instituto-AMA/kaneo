import { useCallback, useEffect, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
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
  /** Arrow keys nudge by a day (Shift: a week); Enter saves, Escape cancels. */
  nudge: (kind: DragKind, event: ReactKeyboardEvent<HTMLElement>) => void;
  /** Leaving the control saves a pending keyboard change. */
  endNudge: () => void;
};

const sameDates = (left: BarDragDates, right: BarDragDates) =>
  left.start.getTime() === right.start.getTime() &&
  left.end.getTime() === right.end.getTime();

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
  // The dates a keyboard adjustment has reached, before it is saved.
  const pendingRef = useRef<BarDragDates | null>(null);
  const saveTokenRef = useRef(0);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    commitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const save = useCallback((next: BarDragDates) => {
    // Keep the new dates on screen until the latest save settles, so the bar
    // does not jump back to its old dates while the request runs.
    const token = ++saveTokenRef.current;
    setPreview(next);
    void Promise.resolve(commitRef.current(next)).finally(() => {
      if (saveTokenRef.current === token) setPreview(null);
    });
  }, []);

  const beginDrag = useCallback(
    (kind: DragKind, event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      if (range.days <= 0) return;

      event.preventDefault();
      event.stopPropagation();

      cleanupRef.current?.();
      saveTokenRef.current += 1;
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
        if (sameDates(next, origin)) {
          setPreview(null);
          return;
        }
        save(next);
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
        cleanupRef.current = null;
        try {
          element.releasePointerCapture(event.pointerId);
        } catch {
          // The pointer was already released.
        }
      };
      cleanupRef.current = cleanup;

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
    [initial, range.days, save, zoom],
  );

  const endNudge = useCallback(() => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    if (sameDates(pending, initial)) setPreview(null);
    else save(pending);
  }, [initial, save]);

  const nudge = useCallback(
    (kind: DragKind, event: ReactKeyboardEvent<HTMLElement>) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        const days =
          (event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 7 : 1);
        const from = pendingRef.current ?? {
          start: initial.start,
          end: initial.end,
        };
        // One pixel per day turns the day count into the drag delta.
        const next = dragDates(kind, from, days, 1);
        pendingRef.current = next;
        setPreview(next);
        return;
      }
      if (!pendingRef.current) return;
      if (event.key === "Enter") {
        event.preventDefault();
        endNudge();
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        pendingRef.current = null;
        setPreview(null);
      }
    },
    [endNudge, initial],
  );

  return { preview, beginDrag, nudge, endNudge };
}
