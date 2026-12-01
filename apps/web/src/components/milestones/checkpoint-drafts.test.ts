import { describe, expect, it } from "vite-plus/test";
import {
  checkpointDrafts,
  checkpointInputs,
  checkpointsChanged,
  isIncompleteDraft,
  newCheckpointDraft,
} from "./checkpoint-drafts";

const saved = [
  { id: "c1", name: "Migration", date: "2026-11-15T12:00:00.000Z" },
];

describe("checkpoint drafts", () => {
  it("round-trips saved checkpoints without a change", () => {
    const inputs = checkpointInputs(checkpointDrafts(saved));
    expect(inputs).toEqual(saved);
    expect(checkpointsChanged(saved, inputs)).toBe(false);
  });

  it("drops blank rows and trims names", () => {
    const drafts = [
      newCheckpointDraft(),
      {
        ...newCheckpointDraft(),
        name: "  Cutover ",
        date: new Date("2026-12-10T12:00:00.000Z"),
      },
    ];
    expect(checkpointInputs(drafts)).toEqual([
      { name: "Cutover", date: "2026-12-10T12:00:00.000Z" },
    ]);
    expect(checkpointsChanged(saved, checkpointInputs(drafts))).toBe(true);
  });

  it("flags a row with only a name or only a date", () => {
    expect(isIncompleteDraft({ ...newCheckpointDraft(), name: "A" })).toBe(
      true,
    );
    expect(
      isIncompleteDraft({ ...newCheckpointDraft(), date: new Date() }),
    ).toBe(true);
    expect(isIncompleteDraft(newCheckpointDraft())).toBe(false);
  });

  it("gives each new row its own key", () => {
    expect(newCheckpointDraft().key).not.toBe(newCheckpointDraft().key);
  });
});
