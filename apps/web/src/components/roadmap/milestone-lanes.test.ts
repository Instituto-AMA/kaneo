import { describe, expect, it } from "vite-plus/test";
import { packMilestoneLanes } from "./milestone-lanes";

describe("packMilestoneLanes", () => {
  it("keeps far-apart milestones in one lane", () => {
    expect(
      packMilestoneLanes([
        { x: 0, labelWidth: 40 },
        { x: 200, labelWidth: 40 },
      ]),
    ).toEqual({ lanes: [0, 0], laneCount: 1 });
  });

  it("stacks a milestone whose diamond falls under the previous name", () => {
    expect(
      packMilestoneLanes([
        { x: 0, labelWidth: 80 },
        { x: 30, labelWidth: 80 },
        { x: 60, labelWidth: 20 },
        { x: 120, labelWidth: 20 },
      ]),
    ).toEqual({ lanes: [0, 1, 2, 0], laneCount: 3 });
  });

  it("reuses the first lane that is free again", () => {
    expect(
      packMilestoneLanes([
        { x: 0, labelWidth: 100 },
        { x: 20, labelWidth: 10 },
        { x: 60, labelWidth: 10 },
      ]),
    ).toEqual({ lanes: [0, 1, 1], laneCount: 2 });
  });

  it("answers in input order when the positions are unsorted", () => {
    expect(
      packMilestoneLanes([
        { x: 30, labelWidth: 80 },
        { x: 0, labelWidth: 80 },
      ]),
    ).toEqual({ lanes: [1, 0], laneCount: 2 });
  });

  it("returns no lanes for no milestones", () => {
    expect(packMilestoneLanes([])).toEqual({ lanes: [], laneCount: 0 });
  });
});
