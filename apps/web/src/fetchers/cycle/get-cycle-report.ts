import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { CycleReport } from "@/types/cycle";

async function getCycleReport({ cycleId }: { cycleId: string }) {
  const response = await client.cycle[":id"].report.$get({
    param: { id: cycleId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as CycleReport;
}

export default getCycleReport;
