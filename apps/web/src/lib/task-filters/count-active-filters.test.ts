import { expect, it } from "vite-plus/test";
import { countActiveFilters } from "./count-active-filters";

it("counts each filtered subject once", () => {
  expect(
    countActiveFilters({
      status: ["todo", "done"],
      priority: null,
      assignee: [],
      dueDate: ["noDueDate"],
      labels: null,
      customFields: { size: ["L"], team: [] },
    }),
  ).toBe(3);
});

it("counts a milestone filter", () => {
  expect(
    countActiveFilters({
      status: null,
      priority: null,
      milestone: ["m1"],
      assignee: null,
      dueDate: null,
      labels: null,
      customFields: null,
    }),
  ).toBe(1);
});

it("counts cycle and estimate filters", () => {
  expect(
    countActiveFilters({
      status: null,
      priority: null,
      cycle: ["current"],
      estimate: ["estimated"],
      assignee: null,
      dueDate: null,
      labels: null,
      customFields: null,
    }),
  ).toBe(2);
});
