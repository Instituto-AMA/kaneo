import { asc, eq } from "drizzle-orm";
import db from "../../database";
import { cycleTable, projectCycleSettingsTable } from "../../database/schema";
import { todayIn } from "../cycle-calendar";
import { EMPTY_CYCLE_PROGRESS, getCycleProgress } from "../cycle-progress";
import { ensureCycles } from "../ensure-cycles";
import {
  assertProjectExists,
  classifyCycleStatus,
  defaultCycleSettings,
} from "./cycle-settings";

export default async function getProjectCycles(projectId: string) {
  await assertProjectExists(projectId);
  await ensureCycles(projectId);

  const [settingsRow] = await db
    .select()
    .from(projectCycleSettingsTable)
    .where(eq(projectCycleSettingsTable.projectId, projectId))
    .limit(1);

  const settings = settingsRow ?? defaultCycleSettings(projectId);
  const today = todayIn(settings.timeZone);

  const cycles = await db
    .select()
    .from(cycleTable)
    .where(eq(cycleTable.projectId, projectId))
    .orderBy(asc(cycleTable.number));

  const progressByCycle = await getCycleProgress(cycles);

  return {
    settings,
    today,
    cycles: cycles.map((cycle) => ({
      ...cycle,
      status: classifyCycleStatus(cycle, today),
      progress: progressByCycle.get(cycle.id) ?? EMPTY_CYCLE_PROGRESS,
    })),
  };
}
