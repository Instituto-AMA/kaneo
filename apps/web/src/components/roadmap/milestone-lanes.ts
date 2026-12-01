/** Room the diamond takes before its name starts. */
const DIAMOND_WIDTH = 14;
/** Space kept between one milestone's name and the next diamond in a lane. */
const LANE_GAP = 10;

export type LaneItem = {
  /** Centre of the diamond, in pixels. */
  x: number;
  /** Width the name needs, in pixels. */
  labelWidth: number;
};

/**
 * Puts each milestone in the first lane where its diamond and name fit after
 * the previous one, so close milestones stack instead of printing over each
 * other. Returns each item's lane, in input order, and how many lanes it took.
 */
export function packMilestoneLanes(items: LaneItem[]): {
  lanes: number[];
  laneCount: number;
} {
  const order = items
    .map((item, index) => ({ ...item, index }))
    .sort((left, right) => left.x - right.x);
  const laneEnds: number[] = [];
  const lanes: number[] = items.map(() => 0);

  for (const item of order) {
    const start = item.x - DIAMOND_WIDTH / 2;
    const end = item.x + DIAMOND_WIDTH / 2 + item.labelWidth + LANE_GAP;
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    lanes[item.index] = lane;
  }

  return { lanes, laneCount: laneEnds.length };
}
