import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  projectCycleSettingsTable,
  projectTable,
  type CycleCadence,
} from "../../database/schema";
import { publishEvent } from "../../events";
import { ensureCycles } from "../ensure-cycles";

export type CycleSettingsResponse = {
  projectId: string;
  enabled: boolean;
  cadence: CycleCadence;
  startWeekday: number;
  upcomingCount: number;
  timeZone: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export function defaultCycleSettings(projectId: string): CycleSettingsResponse {
  return {
    projectId,
    enabled: false,
    cadence: "two_weeks",
    startWeekday: 1,
    upcomingCount: 2,
    timeZone: "UTC",
    createdAt: null,
    updatedAt: null,
  };
}

export function classifyCycleStatus(
  cycle: { startsOn: string; endsOn: string; closedAt: Date | null },
  today: string,
): "current" | "upcoming" | "closed" {
  if (cycle.closedAt !== null) {
    return "closed";
  }
  if (cycle.startsOn <= today && today < cycle.endsOn) {
    return "current";
  }
  return "upcoming";
}

export async function assertProjectExists(projectId: string): Promise<void> {
  const [project] = await db
    .select({ id: projectTable.id })
    .from(projectTable)
    .where(eq(projectTable.id, projectId))
    .limit(1);

  if (!project) {
    throw new HTTPException(404, { message: "Project not found" });
  }
}

export async function getCycleSettings(
  projectId: string,
): Promise<CycleSettingsResponse> {
  await assertProjectExists(projectId);

  const [settings] = await db
    .select()
    .from(projectCycleSettingsTable)
    .where(eq(projectCycleSettingsTable.projectId, projectId))
    .limit(1);

  return settings ?? defaultCycleSettings(projectId);
}

export async function updateCycleSettings(
  projectId: string,
  body: {
    enabled?: boolean;
    cadence?: CycleCadence;
    startWeekday?: number;
    upcomingCount?: number;
    timeZone?: string;
  },
): Promise<CycleSettingsResponse> {
  const updated = await db.transaction(async (tx) => {
    const [project] = await tx
      .select({ id: projectTable.id })
      .from(projectTable)
      .where(eq(projectTable.id, projectId))
      .limit(1);

    if (!project) {
      throw new HTTPException(404, { message: "Project not found" });
    }

    const [existing] = await tx
      .select()
      .from(projectCycleSettingsTable)
      .where(eq(projectCycleSettingsTable.projectId, projectId))
      .limit(1)
      .for("update");

    const nextValues = {
      projectId,
      enabled: body.enabled ?? existing?.enabled ?? false,
      cadence: body.cadence ?? existing?.cadence ?? ("two_weeks" as const),
      startWeekday: body.startWeekday ?? existing?.startWeekday ?? 1,
      upcomingCount: body.upcomingCount ?? existing?.upcomingCount ?? 2,
      timeZone: body.timeZone ?? existing?.timeZone ?? "UTC",
    };

    const [saved] = existing
      ? await tx
          .update(projectCycleSettingsTable)
          .set({
            enabled: nextValues.enabled,
            cadence: nextValues.cadence,
            startWeekday: nextValues.startWeekday,
            upcomingCount: nextValues.upcomingCount,
            timeZone: nextValues.timeZone,
            updatedAt: new Date(),
          })
          .where(eq(projectCycleSettingsTable.projectId, projectId))
          .returning()
      : await tx
          .insert(projectCycleSettingsTable)
          .values(nextValues)
          .returning();

    if (!saved) {
      throw new HTTPException(500, {
        message: "Failed to save cycle settings",
      });
    }

    await ensureCycles(projectId, tx);

    return saved;
  });

  await publishEvent("project.updated", { projectId });

  return updated;
}
