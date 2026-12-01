import {
  PIXELS_PER_DAY,
  dateToX,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";

export type BarGeometry =
  | { kind: "bar"; x: number; width: number }
  | { kind: "diamond"; x: number };

export function barGeometry(
  start: Date | null,
  end: Date | null,
  range: TimelineRange,
  zoom: TimelineZoom,
): BarGeometry | null {
  const pixelsPerDay = PIXELS_PER_DAY[zoom];

  if (start && end) {
    const from = start <= end ? start : end;
    const to = start <= end ? end : start;
    const x = dateToX(from, range, zoom);
    const width = Math.max(
      pixelsPerDay,
      dateToX(to, range, zoom) - x + pixelsPerDay,
    );
    return { kind: "bar", x, width };
  }

  const single = start ?? end;
  if (single) {
    return {
      kind: "diamond",
      x: dateToX(single, range, zoom) + pixelsPerDay / 2,
    };
  }

  return null;
}
