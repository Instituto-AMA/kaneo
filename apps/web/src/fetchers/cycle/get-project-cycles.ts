import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { ProjectCyclesResponse } from "@/types/cycle";

async function getProjectCycles({ projectId }: { projectId: string }) {
  const response = await client.cycle.project[":projectId"].$get({
    param: { projectId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as ProjectCyclesResponse;
}

export default getProjectCycles;
