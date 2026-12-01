import { describe, expect, it } from "vite-plus/test";
import {
  MAX_LABEL_WIDTH,
  milestoneLabelWidths,
} from "./milestone-label-widths";

describe("milestoneLabelWidths", () => {
  it("lets a name run until the next diamond", () => {
    expect(milestoneLabelWidths([0, 100, 400])).toEqual([
      92,
      MAX_LABEL_WIDTH,
      MAX_LABEL_WIDTH,
    ]);
  });

  it("hides a name with no room before the next diamond", () => {
    expect(milestoneLabelWidths([50, 60])).toEqual([null, MAX_LABEL_WIDTH]);
  });

  it("keeps the input order when the positions are unsorted", () => {
    expect(milestoneLabelWidths([300, 0])).toEqual([MAX_LABEL_WIDTH, 160]);
    expect(milestoneLabelWidths([100, 0])).toEqual([MAX_LABEL_WIDTH, 92]);
  });
});
