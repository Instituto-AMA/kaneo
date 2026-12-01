export type Point = { x: number; y: number };

/** Space an arrow keeps from the bar it leaves and the one it enters. */
export const ARROW_GAP = 10;
/** Corner radius of an arrow's bends. */
const CORNER = 5;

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

/**
 * The route of a "blocks" arrow from the end of one bar to the start of
 * another, in an elbow like a Gantt chart's. When the second bar starts too
 * close to (or before) the end of the first, the arrow steps out, runs back
 * along the gap between rows at `detourY`, and comes in from the left.
 */
export function dependencyPoints(
  from: Point,
  to: Point,
  detourY: number,
): Point[] {
  const out = from.x + ARROW_GAP;
  if (to.x - from.x >= ARROW_GAP * 2) {
    return [from, { x: out, y: from.y }, { x: out, y: to.y }, to];
  }
  const into = to.x - ARROW_GAP;
  return [
    from,
    { x: out, y: from.y },
    { x: out, y: detourY },
    { x: into, y: detourY },
    { x: into, y: to.y },
    to,
  ];
}
