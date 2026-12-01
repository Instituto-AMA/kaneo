import { describe, expect, it } from "vite-plus/test";
import { buildTimelineRange } from "@/components/timeline/timeline-scale";
import type { MilestoneWithProgress, RoadmapProject } from "@/types/milestone";
import {
  MAX_MILESTONE_LABEL_WIDTH,
  milestoneLabelWidth,
  ROADMAP_BASE_ROW_HEIGHT,
  ROADMAP_LANE_HEIGHT,
  ROADMAP_LANES_TOP,
  roadmapRowLayout,
} from "./roadmap-row-layout";

const milestone = (
  id: string,
  targetDate: string | null,
  name = id,
): MilestoneWithProgress => ({
  id,
  projectId: "p1",
  name,
  description: null,
  startDate: null,
  targetDate,
  checkpoints: [],
  blockedBy: [],
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  progress: { total: 0, completed: 0, planned: 0, canceled: 0 },
});

const project = (milestones: MilestoneWithProgress[]): RoadmapProject => ({
  id: "p1",
  name: "Project",
  slug: "PR",
  icon: null,
  startDate: null,
  targetDate: null,
  progress: { total: 0, completed: 0, planned: 0, canceled: 0 },
  milestones,
});

const range = buildTimelineRange(
  [new Date("2026-11-01T12:00:00Z"), new Date("2026-12-31T12:00:00Z")],
  "quarter",
);

describe("roadmapRowLayout", () => {
  it("keeps the base height for a project without dated milestones", () => {
    const layout = roadmapRowLayout(
      project([milestone("a", null)]),
      range,
      "quarter",
    );
    expect(layout.milestones).toEqual([]);
    expect(layout.height).toBe(ROADMAP_BASE_ROW_HEIGHT);
  });

  it("stacks milestones a few days apart and grows the row for each lane", () => {
    const layout = roadmapRowLayout(
      project([
        milestone("a", "2026-11-10T12:00:00Z", "Laboratório"),
        milestone("b", "2026-11-11T12:00:00Z", "Financeiro base"),
        milestone("c", "2026-11-15T12:00:00Z", "Relatórios"),
      ]),
      range,
      "quarter",
    );
    expect(layout.milestones.map(({ lane }) => lane)).toEqual([0, 1, 2]);
    expect(layout.height).toBe(ROADMAP_LANES_TOP + 3 * ROADMAP_LANE_HEIGHT + 8);
  });

  it("puts far-apart milestones in the same lane", () => {
    const layout = roadmapRowLayout(
      project([
        milestone("a", "2026-11-01T12:00:00Z"),
        milestone("b", "2026-12-20T12:00:00Z"),
      ]),
      range,
      "quarter",
    );
    expect(layout.milestones.map(({ lane }) => lane)).toEqual([0, 0]);
  });
});

describe("milestoneLabelWidth", () => {
  it("grows with the name up to a cap", () => {
    expect(milestoneLabelWidth("CRM")).toBeLessThan(
      milestoneLabelWidth("Marketing"),
    );
    expect(milestoneLabelWidth("x".repeat(200))).toBe(
      MAX_MILESTONE_LABEL_WIDTH,
    );
  });
});
