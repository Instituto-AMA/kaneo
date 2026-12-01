import { describe, expect, it } from "vite-plus/test";
import { reaches } from "./milestone-dependencies";

describe("reaches", () => {
  const edges = [
    { blocker: "a", blocked: "b" },
    { blocker: "b", blocked: "c" },
    { blocker: "x", blocked: "a" },
  ];

  it("follows blocks edges through other milestones", () => {
    expect(reaches(edges, "a", new Set(["c"]))).toBe(true);
    expect(reaches(edges, "x", new Set(["c"]))).toBe(true);
  });

  it("does not walk edges backwards", () => {
    expect(reaches(edges, "c", new Set(["a"]))).toBe(false);
    expect(reaches(edges, "b", new Set(["x"]))).toBe(false);
  });

  it("stops on loops already stored", () => {
    expect(
      reaches(
        [
          { blocker: "a", blocked: "b" },
          { blocker: "b", blocked: "a" },
        ],
        "a",
        new Set(["z"]),
      ),
    ).toBe(false);
  });
});
