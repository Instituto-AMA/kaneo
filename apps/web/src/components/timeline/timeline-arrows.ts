import { startOfDay } from "date-fns";
import {
  dependencyPoints,
  type Point,
  roundedPolyline,
} from "./dependency-path";

/** Where a bar sits on the track, and the dates it stands for. */
export type PlacedBar = {
  startX: number;
  endX: number;
  centerY: number;
  /** Top of the row, used to route a detour through the gap above it. */
  rowTop: number;
  rowBottom: number;
  start: Date | null;
  end: Date | null;
};

export type TimelineLink = {
  id: string;
  /** The bar that blocks. */
  from: string;
  /** The bar that waits for it. */
  to: string;
};

export type TimelineArrow = TimelineLink & {
  d: string;
  /** The waiting bar starts before the blocking one ends. */
  conflict: boolean;
  /** Middle of the arrow, where its remove control sits. */
  mid: Point;
};

/**
 * The arrows to draw between bars on screen. A link whose bars are not both
 * shown (collapsed, undated) is skipped.
 */
export function timelineArrows(
  bars: ReadonlyMap<string, PlacedBar>,
  links: TimelineLink[],
): TimelineArrow[] {
  const arrows: TimelineArrow[] = [];
  for (const link of links) {
    const from = bars.get(link.from);
    const to = bars.get(link.to);
    if (!from || !to || link.from === link.to) continue;

    const blockerEnd = from.end ?? from.start;
    const waiterStart = to.start ?? to.end;
    const conflict = Boolean(
      blockerEnd &&
      waiterStart &&
      startOfDay(waiterStart) < startOfDay(blockerEnd),
    );
    const detourY = to.centerY > from.centerY ? to.rowTop : to.rowBottom;
    const points = dependencyPoints(
      { x: from.endX, y: from.centerY },
      { x: to.startX, y: to.centerY },
      detourY,
    );
    const middle = points[Math.floor(points.length / 2)] ?? points[0];
    arrows.push({
      ...link,
      d: roundedPolyline(points),
      conflict,
      mid: middle,
    });
  }
  return arrows;
}
