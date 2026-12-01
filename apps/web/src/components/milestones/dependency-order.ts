type Blockable = { id: string; blockedBy: string[] };

/**
 * Milestones in the order their work flows: each one comes after everything
 * that blocks it, and a chain sits together, so an arrow usually drops to
 * the next row instead of crossing the chart. Milestones with no
 * dependencies, and ties inside a chain, keep their given order.
 */
export function dependencyOrder<T extends Blockable>(milestones: T[]): T[] {
  const index = new Map(milestones.map((milestone, at) => [milestone.id, at]));
  const blocks = new Map<string, string[]>();
  const waitingOn = new Map<string, number>();
  for (const milestone of milestones) {
    const blockers = milestone.blockedBy.filter(
      (id) => id !== milestone.id && index.has(id),
    );
    waitingOn.set(milestone.id, new Set(blockers).size);
    for (const blocker of new Set(blockers)) {
      blocks.set(blocker, [...(blocks.get(blocker) ?? []), milestone.id]);
    }
  }

  // Chains linked in either direction are laid out as one group, placed
  // where its first member was.
  const group = new Map(milestones.map((m) => [m.id, m.id]));
  const find = (id: string): string => {
    const parent = group.get(id) as string;
    if (parent === id) return id;
    const root = find(parent);
    group.set(id, root);
    return root;
  };
  for (const [blocker, blocked] of blocks) {
    for (const id of blocked) {
      const a = find(blocker);
      const b = find(id);
      if (a === b) continue;
      const first = (index.get(a) as number) < (index.get(b) as number);
      group.set(first ? b : a, first ? a : b);
    }
  }

  const byIndex = (a: string, b: string) =>
    (index.get(a) as number) - (index.get(b) as number);
  const members = new Map<string, string[]>();
  for (const milestone of milestones) {
    const root = find(milestone.id);
    members.set(root, [...(members.get(root) ?? []), milestone.id]);
  }

  const ordered: string[] = [];
  for (const ids of members.values()) {
    // Depth first: once a milestone is placed, whatever it just unblocked
    // goes right under it.
    const stack = ids.filter((id) => waitingOn.get(id) === 0).sort(byIndex);
    stack.reverse();
    const placed = new Set<string>();
    while (stack.length) {
      const id = stack.pop() as string;
      if (placed.has(id)) continue;
      placed.add(id);
      ordered.push(id);
      const freed: string[] = [];
      for (const next of blocks.get(id) ?? []) {
        const left = (waitingOn.get(next) as number) - 1;
        waitingOn.set(next, left);
        if (left === 0) freed.push(next);
      }
      stack.push(...freed.sort(byIndex).reverse());
    }
    // A loop the API should have refused still shows, in its given order.
    for (const id of ids) if (!placed.has(id)) ordered.push(id);
  }

  const byId = new Map(milestones.map((m) => [m.id, m]));
  return ordered.map((id) => byId.get(id) as T);
}
