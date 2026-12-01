import { describe, expect, it } from "vite-plus/test";
import { isCanceledColumn } from "./canceled-column";

describe("isCanceledColumn", () => {
  it("matches final columns named as canceled, with or without a suffix", () => {
    expect(isCanceledColumn({ slug: "canceled", isFinal: true })).toBe(true);
    expect(isCanceledColumn({ slug: "canceled-2", isFinal: true })).toBe(true);
    expect(isCanceledColumn({ slug: "cancelado", isFinal: true })).toBe(true);
    expect(isCanceledColumn({ slug: "duplicate", isFinal: true })).toBe(true);
    expect(isCanceledColumn({ slug: "won-t-do", isFinal: true })).toBe(true);
  });

  it("leaves done and non-final columns alone", () => {
    expect(isCanceledColumn({ slug: "done", isFinal: true })).toBe(false);
    expect(isCanceledColumn({ slug: "canceled", isFinal: false })).toBe(false);
    expect(isCanceledColumn({ slug: "canceled-review", isFinal: true })).toBe(
      false,
    );
  });
});
