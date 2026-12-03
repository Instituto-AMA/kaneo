export type WorkspaceLabelEntry = {
  id: string;
  name: string;
  color: string;
  taskId: string | null;
  deletionStartedAt?: string | Date | null;
};

export type TaskWithLabelsEntry = {
  id: string;
  labels?: ReadonlyArray<{ id: string; name: string; color: string }>;
};

export type BulkLabelEntry = {
  id: string;
  name: string;
  color: string;
  assignedCount: number;
};

export function getBulkLabelSets(
  workspaceLabels: ReadonlyArray<WorkspaceLabelEntry>,
  selectedTaskIds: ReadonlySet<string>,
  projectTasks: ReadonlyArray<TaskWithLabelsEntry> = [],
): {
  labels: BulkLabelEntry[];
  removableLabels: BulkLabelEntry[];
} {
  const deletingNames = new Set(
    workspaceLabels
      .filter((label) => Boolean(label.deletionStartedAt))
      .map((label) => label.name),
  );

  const byName = new Map<
    string,
    { id: string; name: string; color: string; isWorkspaceRoot: boolean }
  >();
  const taskIdsByName = new Map<string, Set<string>>();

  const recordTaskAssignment = (name: string, taskId: string) => {
    let ids = taskIdsByName.get(name);
    if (!ids) {
      ids = new Set();
      taskIdsByName.set(name, ids);
    }
    ids.add(taskId);
  };

  for (const label of workspaceLabels) {
    if (deletingNames.has(label.name)) continue;

    const isRoot = label.taskId === null;
    const existing = byName.get(label.name);
    if (!existing || (isRoot && !existing.isWorkspaceRoot)) {
      byName.set(label.name, {
        id: label.id,
        name: label.name,
        color: label.color,
        isWorkspaceRoot: isRoot,
      });
    }

    if (label.taskId !== null && selectedTaskIds.has(label.taskId)) {
      recordTaskAssignment(label.name, label.taskId);
    }
  }

  for (const task of projectTasks) {
    if (!selectedTaskIds.has(task.id) || !task.labels) continue;
    for (const label of task.labels) {
      if (deletingNames.has(label.name)) continue;
      if (!byName.has(label.name)) {
        byName.set(label.name, {
          id: label.id,
          name: label.name,
          color: label.color,
          isWorkspaceRoot: false,
        });
      }
      recordTaskAssignment(label.name, task.id);
    }
  }

  const labels: BulkLabelEntry[] = Array.from(byName.values()).map((entry) => ({
    id: entry.id,
    name: entry.name,
    color: entry.color,
    assignedCount: taskIdsByName.get(entry.name)?.size ?? 0,
  }));

  const removableLabels = labels.filter((entry) => entry.assignedCount > 0);

  return { labels, removableLabels };
}
