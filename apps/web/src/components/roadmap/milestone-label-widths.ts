/** Widest a milestone name may grow when nothing follows it. */
export const MAX_LABEL_WIDTH = 160;
/** Narrower than this, a name is unreadable and is left to the tooltip. */
export const MIN_LABEL_WIDTH = 24;
/** Space kept between a name and the next diamond. */
const LABEL_GAP = 8;

/**
 * Width each milestone name may take, given the diamonds' x positions. A name
 * starts at its diamond and stops before the next one, so close milestones
 * never print over each other. `null` means there is no room for the name.
 */
export function milestoneLabelWidths(xs: number[]): (number | null)[] {
  const order = xs
    .map((x, index) => ({ x, index }))
    .sort((left, right) => left.x - right.x);
  const widths: (number | null)[] = xs.map(() => null);

  order.forEach(({ x, index }, position) => {
    const next = order[position + 1];
    const room = next ? next.x - x - LABEL_GAP : MAX_LABEL_WIDTH;
    const width = Math.min(room, MAX_LABEL_WIDTH);
    widths[index] = width >= MIN_LABEL_WIDTH ? width : null;
  });

  return widths;
}
