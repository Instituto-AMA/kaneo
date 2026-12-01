export type Point = { x: number; y: number };

/** How far an arrow steps out of a bar before it turns. */
export const ARROW_GAP = 12;
/** Corner radius of a detour's bends. */
const CORNER = 8;
/** The arrowhead stops this short of the bar so its tip stays visible. */
const TIP_GAP = 2;
/** Room the arrow needs going forward to take a single smooth curve. */
const MIN_CURVE_RUN = ARROW_GAP * 2;

/**
 * SVG path through `points`, with each bend rounded. The radius shrinks on a
 * short segment so a tight bend never overshoots.
 */
export function roundedPolyline(points: Point[], radius = CORNER): string {
  if (points.length === 0) return "";
  const [first, ...rest] = points;
  let d = `M ${first.x} ${first.y}`;
  for (let index = 0; index < rest.length; index++) {
    const current = rest[index];
    const next = rest[index + 1];
    const previous = points[index];
    if (!next) {
      d += ` L ${current.x} ${current.y}`;
      break;
    }
    const inLength = Math.hypot(current.x - previous.x, current.y - previous.y);
    const outLength = Math.hypot(next.x - current.x, next.y - current.y);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    const before = {
      x: current.x - ((current.x - previous.x) / (inLength || 1)) * r,
      y: current.y - ((current.y - previous.y) / (inLength || 1)) * r,
    };
    const after = {
      x: current.x + ((next.x - current.x) / (outLength || 1)) * r,
      y: current.y + ((next.y - current.y) / (outLength || 1)) * r,
    };
    d += ` L ${before.x} ${before.y} Q ${current.x} ${current.y} ${after.x} ${after.y}`;
  }
  return d;
}

export type DependencyPath = {
  d: string;
  /** Middle of the route, where a control for the arrow can sit. */
  mid: Point;
};

/**
 * The route of a "blocks" arrow from the end of one bar to the start of
 * another. With room ahead it is one smooth S curve that leaves and enters
 * level. When the second bar starts at or before the end of the first, it
 * steps out, runs back along the gap between the rows at `gapY`, and comes
 * in from the left, so it never cuts through either bar.
 */
export function dependencyPath(
  from: Point,
  to: Point,
  gapY: number,
): DependencyPath {
  const end = { x: to.x - TIP_GAP, y: to.y };
  const run = end.x - from.x;
  if (run >= MIN_CURVE_RUN) {
    const pull = Math.min(Math.max(run / 2, ARROW_GAP), 96);
    return {
      d: `M ${from.x} ${from.y} C ${from.x + pull} ${from.y} ${end.x - pull} ${end.y} ${end.x} ${end.y}`,
      mid: { x: (from.x + end.x) / 2, y: (from.y + end.y) / 2 },
    };
  }
  const out = from.x + ARROW_GAP;
  const into = end.x - ARROW_GAP;
  return {
    d: roundedPolyline([
      from,
      { x: out, y: from.y },
      { x: out, y: gapY },
      { x: into, y: gapY },
      { x: into, y: end.y },
      end,
    ]),
    mid: { x: (out + into) / 2, y: gapY },
  };
}
