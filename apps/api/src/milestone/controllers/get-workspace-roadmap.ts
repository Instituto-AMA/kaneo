import { and, eq, inArray, isNull } from "drizzle-orm";
import db from "../../database";
import { milestoneTable, projectTable } from "../../database/schema";
import { projectAccessCondition } from "../../project-access/project-access-condition";
import { deriveProjectRange, sumProgress } from "./derive-project-range";
import { getBlockedBy } from "./milestone-dependencies";
import { EMPTY_PROGRESS, getMilestoneProgress } from "./milestone-progress";

export default async function getWorkspaceRoadmap(
  workspaceId: string,
  userId: string,
) {
  const projects = await db
    .select({
      id: projectTable.id,
      name: projectTable.name,
      slug: projectTable.slug,
      icon: projectTable.icon,
    })
    .from(projectTable)
    .where(
      and(
        eq(projectTable.workspaceId, workspaceId),
        isNull(projectTable.archivedAt),
        projectAccessCondition(userId, projectTable.id),
      ),
    )
    // `id` is the deterministic tie-breaker: rows sharing both a position and
    // a createdAt would otherwise come back in an unspecified order.
    .orderBy(projectTable.position, projectTable.createdAt, projectTable.id);

  if (projects.length === 0) {
    return [];
  }

  const milestones = await db
    .select({
      id: milestoneTable.id,
      projectId: milestoneTable.projectId,
      name: milestoneTable.name,
      description: milestoneTable.description,
      startDate: milestoneTable.startDate,
      targetDate: milestoneTable.targetDate,
      checkpoints: milestoneTable.checkpoints,
      position: milestoneTable.position,
      createdAt: milestoneTable.createdAt,
      updatedAt: milestoneTable.updatedAt,
    })
    .from(milestoneTable)
    .where(
      inArray(
        milestoneTable.projectId,
        projects.map((project) => project.id),
      ),
    )
    .orderBy(
      milestoneTable.position,
      milestoneTable.createdAt,
      milestoneTable.id,
    );

  // One grouped query for every milestone of every project: the roadmap never
  // loads a project's tasks one milestone at a time.
  const milestoneIds = milestones.map((milestone) => milestone.id);
  const [progressByMilestone, blockedByMilestone] = await Promise.all([
    getMilestoneProgress(milestoneIds),
    getBlockedBy(db, milestoneIds),
  ]);

  const milestonesByProject = new Map<string, typeof milestones>();
  for (const milestone of milestones) {
    const projectMilestones =
      milestonesByProject.get(milestone.projectId) ?? [];
    projectMilestones.push(milestone);
    milestonesByProject.set(milestone.projectId, projectMilestones);
  }

  return projects.map((project) => {
    const projectMilestones = milestonesByProject.get(project.id) ?? [];
    const milestonesWithProgress = projectMilestones.map((milestone) => ({
      ...milestone,
      blockedBy: blockedByMilestone.get(milestone.id) ?? [],
      progress: progressByMilestone.get(milestone.id) ?? EMPTY_PROGRESS,
    }));
    const range = deriveProjectRange(projectMilestones);

    return {
      id: project.id,
      name: project.name,
      slug: project.slug,
      icon: project.icon,
      startDate: range.startDate,
      targetDate: range.targetDate,
      progress: sumProgress(
        milestonesWithProgress.map((milestone) => milestone.progress),
      ),
      milestones: milestonesWithProgress,
    };
  });
}
