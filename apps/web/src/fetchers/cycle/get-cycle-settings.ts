import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { CycleSettings } from "@/types/cycle";

async function getCycleSettings({ projectId }: { projectId: string }) {
  const response = await client.cycle.project[":projectId"].settings.$get({
    param: { projectId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as CycleSettings;
}

export default getCycleSettings;
