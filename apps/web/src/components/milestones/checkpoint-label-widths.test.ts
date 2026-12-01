import { describe, expect, it } from "vite-plus/test";
import {
  checkpointLabelWidths,
  MAX_CHECKPOINT_LABEL_WIDTH,
} from "./checkpoint-label-widths";

describe("checkpointLabelWidths", () => {
  it("lets a name run until the next dot", () => {
    expect(checkpointLabelWidths([0, 100])).toEqual([
      94,
      MAX_CHECKPOINT_LABEL_WIDTH,
    ]);
  });

  it("hides a name with no room and keeps the input order", () => {
    expect(checkpointLabelWidths([60, 50])).toEqual([
      MAX_CHECKPOINT_LABEL_WIDTH,
      null,
    ]);
  });
});
