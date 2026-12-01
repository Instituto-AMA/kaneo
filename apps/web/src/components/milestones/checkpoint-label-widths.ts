/** Widest a checkpoint name may grow when nothing follows it. */
export const MAX_CHECKPOINT_LABEL_WIDTH = 140;
/** Narrower than this, a name is unreadable and is left to the tooltip. */
const MIN_LABEL_WIDTH = 24;
/** Space kept between a name and the next dot. */
const LABEL_GAP = 6;

/**
 * Width each checkpoint name may take under its dot, given the dots' x
 * positions: a name stops before the next dot so close checkpoints never
 * print over each other. `null` means there is no room for the name.
 */
export function checkpointLabelWidths(xs: number[]): (number | null)[] {
  const order = xs
    .map((x, index) => ({ x, index }))
    .sort((left, right) => left.x - right.x);
  const widths: (number | null)[] = xs.map(() => null);

  order.forEach(({ x, index }, position) => {
    const next = order[position + 1];
    const room = next ? next.x - x - LABEL_GAP : MAX_CHECKPOINT_LABEL_WIDTH;
    const width = Math.min(room, MAX_CHECKPOINT_LABEL_WIDTH);
    widths[index] = width >= MIN_LABEL_WIDTH ? width : null;
  });

  return widths;
}
