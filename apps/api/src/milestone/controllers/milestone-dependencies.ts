import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type db from "../../database";
import {
  milestoneDependencyTable,
  milestoneTable,
} from "../../database/schema";

type Database = typeof db;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Reader = Database | Transaction;

/** For each milestone, the ids of the milestones that block it. */
export async function getBlockedBy(
  reader: Reader,
  milestoneIds: string[],
): Promise<Map<string, string[]>> {
  const blockedBy = new Map<string, string[]>();
  if (milestoneIds.length === 0) return blockedBy;

  const rows = await reader
    .select({
      blocker: milestoneDependencyTable.blockerMilestoneId,
      blocked: milestoneDependencyTable.blockedMilestoneId,
    })
    .from(milestoneDependencyTable)
    .where(inArray(milestoneDependencyTable.blockedMilestoneId, milestoneIds))
    .orderBy(milestoneDependencyTable.createdAt);

  for (const { blocker, blocked } of rows) {
    blockedBy.set(blocked, [...(blockedBy.get(blocked) ?? []), blocker]);
  }
  return blockedBy;
}

/**
 * Whether `from` reaches `to` by following "blocks" edges. Used to refuse a
 * dependency that would close a loop: if the blocked milestone already
 * blocks the blocker, directly or through others, nothing could start.
 */
export function reaches(
  edges: { blocker: string; blocked: string }[],
  from: string,
  to: ReadonlySet<string>,
): boolean {
  const next = new Map<string, string[]>();
  for (const { blocker, blocked } of edges) {
    next.set(blocker, [...(next.get(blocker) ?? []), blocked]);
  }
  const seen = new Set<string>([from]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const target of next.get(current) ?? []) {
      if (to.has(target)) return true;
      if (seen.has(target)) continue;
      seen.add(target);
      queue.push(target);
    }
  }
  return false;
}

/**
 * Replaces the milestones that block `milestone` with `blockerIds`. Each
 * blocker must be another milestone of the same project, and the result must
 * not form a loop.
 */
export async function replaceBlockedBy(
  tx: Transaction,
  milestone: { id: string; projectId: string },
  blockerIds: string[],
) {
  const blockers = [...new Set(blockerIds)];
  if (blockers.includes(milestone.id)) {
    throw new HTTPException(400, {
      message: "A milestone can't block itself",
    });
  }

  if (blockers.length > 0) {
    const found = await tx
      .select({ id: milestoneTable.id })
      .from(milestoneTable)
      .where(
        and(
          inArray(milestoneTable.id, blockers),
          eq(milestoneTable.projectId, milestone.projectId),
        ),
      );
    if (found.length !== blockers.length) {
      throw new HTTPException(400, {
        message: "A blocking milestone does not belong to this project",
      });
    }

    const projectEdges = await tx
      .select({
        blocker: milestoneDependencyTable.blockerMilestoneId,
        blocked: milestoneDependencyTable.blockedMilestoneId,
      })
      .from(milestoneDependencyTable)
      .innerJoin(
        milestoneTable,
        eq(milestoneTable.id, milestoneDependencyTable.blockedMilestoneId),
      )
      .where(eq(milestoneTable.projectId, milestone.projectId));

    if (reaches(projectEdges, milestone.id, new Set(blockers))) {
      throw new HTTPException(400, {
        message: "These milestones would block each other in a loop",
      });
    }
  }

  await tx
    .delete(milestoneDependencyTable)
    .where(eq(milestoneDependencyTable.blockedMilestoneId, milestone.id));

  if (blockers.length > 0) {
    await tx.insert(milestoneDependencyTable).values(
      blockers.map((blocker) => ({
        blockerMilestoneId: blocker,
        blockedMilestoneId: milestone.id,
      })),
    );
  }

  return blockers;
}
