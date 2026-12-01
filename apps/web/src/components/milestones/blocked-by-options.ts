type DependencyNode = { id: string; name: string; blockedBy: string[] };

export type BlockedByOption = { value: string; label: string };

/**
 * Milestones that `currentId` already blocks, directly or through others.
 * Picking one of them as a blocker would close a loop, which the API refuses.
 */
export function milestonesBlockedBy(
  milestones: DependencyNode[],
  currentId: string,
): Set<string> {
  const blocks = new Map<string, string[]>();
  for (const milestone of milestones) {
    for (const blocker of milestone.blockedBy) {
      blocks.set(blocker, [...(blocks.get(blocker) ?? []), milestone.id]);
    }
  }
  const reached = new Set<string>();
  const queue = [currentId];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    for (const next of blocks.get(id) ?? []) {
      if (reached.has(next)) continue;
      reached.add(next);
      queue.push(next);
    }
  }
  return reached;
}

/**
 * The milestones that may block `currentId`: every other milestone of the
 * project except those it already blocks. A new milestone (no id yet) can be
 * blocked by any of them.
 */
export function blockedByOptions(
  milestones: DependencyNode[],
  currentId: string | null,
): BlockedByOption[] {
  const loops = currentId
    ? milestonesBlockedBy(milestones, currentId)
    : new Set<string>();
  return milestones
    .filter(
      (milestone) => milestone.id !== currentId && !loops.has(milestone.id),
    )
    .map((milestone) => ({ value: milestone.id, label: milestone.name }));
}
