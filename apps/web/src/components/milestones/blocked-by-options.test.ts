import { describe, expect, it } from "vite-plus/test";
import { blockedByOptions, milestonesBlockedBy } from "./blocked-by-options";

const milestones = [
  { id: "a", name: "Alpha", blockedBy: [] },
  { id: "b", name: "Beta", blockedBy: ["a"] },
  { id: "c", name: "Gamma", blockedBy: ["b"] },
  { id: "d", name: "Delta", blockedBy: [] },
];

describe("blocked-by options", () => {
  it("finds what a milestone blocks, through others too", () => {
    expect([...milestonesBlockedBy(milestones, "a")].sort()).toEqual([
      "b",
      "c",
    ]);
    expect(milestonesBlockedBy(milestones, "c").size).toBe(0);
  });

  it("offers every other milestone that would not close a loop", () => {
    expect(blockedByOptions(milestones, "a").map(({ value }) => value)).toEqual(
      ["d"],
    );
    expect(blockedByOptions(milestones, "c").map(({ value }) => value)).toEqual(
      ["a", "b", "d"],
    );
    expect(blockedByOptions(milestones, null)).toHaveLength(4);
  });
});
