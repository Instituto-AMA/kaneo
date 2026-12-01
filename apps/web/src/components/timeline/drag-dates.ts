import { addDays } from "date-fns";

export type DragKind = "start" | "end" | "move";

export function dragDates(
  kind: DragKind,
  initial: { start: Date; end: Date },
  deltaX: number,
  pixelsPerDay: number,
): { start: Date; end: Date } {
  const deltaDays = Math.round(deltaX / pixelsPerDay);

  if (kind === "start") {
    const start = addDays(initial.start, deltaDays);
    return {
      start: start > initial.end ? initial.end : start,
      end: initial.end,
    };
  }

  if (kind === "end") {
    const end = addDays(initial.end, deltaDays);
    return {
      start: initial.start,
      end: end < initial.start ? initial.start : end,
    };
  }

  return {
    start: addDays(initial.start, deltaDays),
    end: addDays(initial.end, deltaDays),
  };
}
