import { parseISO } from "date-fns";
import { describe, expect, it } from "vite-plus/test";
import { SLIDE_DAYS, slideWindow } from "./slide-window.js";

const timeline = {
  rangeStart: parseISO("2026-03-01"),
  minimumStart: parseISO("2026-02-10"),
  maximumStart: parseISO("2026-06-01"),
};

describe("slideWindow", () => {
  it("moves the window by a block of days", () => {
    expect(
      slideWindow({ ...timeline, minimumStart: parseISO("2026-01-01") }, -1)
        .days,
    ).toBe(-SLIDE_DAYS);
    expect(slideWindow(timeline, 1).days).toBe(SLIDE_DAYS);
  });

  it("stops at the span the tasks allow", () => {
    const back = slideWindow(timeline, -1);
    expect(back.start).toEqual(timeline.minimumStart);
    expect(back.days).toBe(-19);
    expect(
      slideWindow({ ...timeline, rangeStart: timeline.maximumStart }, 1).days,
    ).toBe(0);
  });
});
