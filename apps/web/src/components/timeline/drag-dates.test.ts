import { describe, expect, it } from "vite-plus/test";
import { dragDates } from "./drag-dates";

const initial = {
  start: new Date(2026, 0, 10),
  end: new Date(2026, 0, 20),
};

describe("dragDates", () => {
  it("moves the start date", () => {
    expect(dragDates("start", initial, 3 * 14, 14)).toEqual({
      start: new Date(2026, 0, 13),
      end: initial.end,
    });
  });

  it("never moves the start date past the end date", () => {
    expect(dragDates("start", initial, 20 * 14, 14)).toEqual({
      start: initial.end,
      end: initial.end,
    });
  });

  it("moves the end date", () => {
    expect(dragDates("end", initial, -3 * 14, 14)).toEqual({
      start: initial.start,
      end: new Date(2026, 0, 17),
    });
  });

  it("never moves the end date before the start date", () => {
    expect(dragDates("end", initial, -20 * 14, 14)).toEqual({
      start: initial.start,
      end: initial.start,
    });
  });

  it("shifts both dates when moving", () => {
    expect(dragDates("move", initial, 2 * 14, 14)).toEqual({
      start: new Date(2026, 0, 12),
      end: new Date(2026, 0, 22),
    });
  });

  it("rounds the pixel delta to whole days", () => {
    expect(dragDates("move", initial, 5, 14)).toEqual(initial);
  });
});
