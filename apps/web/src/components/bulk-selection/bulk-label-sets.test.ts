import { describe, expect, it } from "vite-plus/test";
import { getBulkLabelSets } from "./bulk-label-sets";

describe("getBulkLabelSets", () => {
  it("prefers workspace root label IDs and counts assignments on selected tasks", () => {
    const workspaceLabels = [
      { id: "task-copy-1", name: "Bug", color: "red", taskId: "task-1" },
      { id: "root-bug", name: "Bug", color: "red", taskId: null },
      { id: "root-docs", name: "Docs", color: "blue", taskId: null },
    ];
    const selected = new Set(["task-1", "task-2"]);
    const tasks = [
      {
        id: "task-1",
        labels: [{ id: "task-copy-1", name: "Bug", color: "red" }],
      },
      { id: "task-2", labels: [] },
    ];

    const result = getBulkLabelSets(workspaceLabels, selected, tasks);

    expect(result.labels).toEqual([
      { id: "root-bug", name: "Bug", color: "red", assignedCount: 1 },
      { id: "root-docs", name: "Docs", color: "blue", assignedCount: 0 },
    ]);
    expect(result.removableLabels).toEqual([
      { id: "root-bug", name: "Bug", color: "red", assignedCount: 1 },
    ]);
  });

  it("falls back to cached task labels and excludes labels pending deletion", () => {
    const workspaceLabels = [
      {
        id: "root-old",
        name: "Deprecated",
        color: "gray",
        taskId: null,
        deletionStartedAt: "2026-12-01T00:00:00.000Z",
      },
    ];
    const selected = new Set(["task-1"]);
    const tasks = [
      {
        id: "task-1",
        labels: [
          { id: "copy-fe", name: "Frontend", color: "purple" },
          { id: "copy-old", name: "Deprecated", color: "gray" },
        ],
      },
    ];

    const result = getBulkLabelSets(workspaceLabels, selected, tasks);

    expect(result.removableLabels).toEqual([
      { id: "copy-fe", name: "Frontend", color: "purple", assignedCount: 1 },
    ]);
  });
});
