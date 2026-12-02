import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { cycleTable, projectCycleSettingsTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { todayIn } from "../cycle-calendar";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "../cycle-progress";
import { classifyCycleStatus, defaultCycleSettings } from "./cycle-settings";

export default async function updateCycle(
  id: string,
  body: { name?: string | null; description?: string | null },
) {
  const [existing] = await db
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.id, id))
    .limit(1);

  if (!existing) {
    throw new HTTPException(404, { message: "Cycle not found" });
  }

  const normalizedName =
    body.name === undefined ? existing.name : body.name?.trim() || null;
  const normalizedDescription =
    body.description === undefined
      ? existing.description
      : (body.description ?? null);

  const [updated] = await db
    .update(cycleTable)
    .set({
      name: normalizedName,
      description: normalizedDescription,
    })
    .where(eq(cycleTable.id, id))
    .returning();

  if (!updated) {
    throw new HTTPException(500, { message: "Failed to update cycle" });
  }

  const [settingsRow] = await db
    .select()
    .from(projectCycleSettingsTable)
    .where(eq(projectCycleSettingsTable.projectId, updated.projectId))
    .limit(1);

  const settings = settingsRow ?? defaultCycleSettings(updated.projectId);
  const today = todayIn(settings.timeZone);
  const progressByCycle = await getCycleProgress([updated]);

  await publishEvent("project.updated", { projectId: updated.projectId });

  return {
    ...updated,
    status: classifyCycleStatus(updated, today),
    progress: progressByCycle.get(updated.id) ?? EMPTY_CYCLE_PROGRESS,
  };
}
