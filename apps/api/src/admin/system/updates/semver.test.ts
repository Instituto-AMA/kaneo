import { describe, expect, it } from "vite-plus/test";
import { compareSemver, isNewerSemver, normalizeSemver } from "./semver";

describe("updates semver helpers", () => {
  it("normalizes clean vX.Y.Z and X.Y.Z values and rejects malformed input", () => {
    expect(normalizeSemver("v0.2.0")).toBe("0.2.0");
    expect(normalizeSemver("1.10.3")).toBe("1.10.3");
    expect(normalizeSemver("v0.2.0-rc.1")).toBeNull();
    expect(normalizeSemver("0.2.0\n")).toBeNull();
    expect(normalizeSemver("latest")).toBeNull();
  });

  it("compares SemVer tuples accurately", () => {
    expect(compareSemver("v0.2.0", "0.1.9")).toBe(1);
    expect(compareSemver("0.1.10", "0.1.2")).toBe(1);
    expect(compareSemver("v1.0.0", "1.0.0")).toBe(0);
    expect(compareSemver("0.1.0", "0.2.0")).toBe(-1);
    expect(isNewerSemver("v0.2.0", "0.1.0")).toBe(true);
    expect(isNewerSemver("v0.1.0", "0.1.0")).toBe(false);
    expect(isNewerSemver("v0.1.0", "0.2.0")).toBe(false);
  });
});
