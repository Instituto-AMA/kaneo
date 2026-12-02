import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { CycleCadence, CycleSettings } from "@/types/cycle";

export type UpdateCycleSettingsInput = {
  projectId: string;
  enabled?: boolean;
  cadence?: CycleCadence;
  startWeekday?: number;
  upcomingCount?: number;
  timeZone?: string;
};

async function updateCycleSettings({
  projectId,
  ...body
}: UpdateCycleSettingsInput) {
  const response = await client.cycle.project[":projectId"].settings.$put({
    param: { projectId },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as CycleSettings;
}

export default updateCycleSettings;
