import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { CycleWithProgress } from "@/types/cycle";

export type UpdateCycleInput = {
  id: string;
  name?: string | null;
  description?: string | null;
  startsOn?: string;
  endsOn?: string;
  resetDates?: boolean;
  isOff?: boolean;
};

async function updateCycle({ id, ...body }: UpdateCycleInput) {
  const response = await client.cycle[":id"].$put({
    param: { id },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as CycleWithProgress;
}

export default updateCycle;
