import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";
import type { Milestone } from "@/types/milestone";

export type UpdateMilestoneRequest = {
  id: string;
  name?: string;
  description?: string | null;
  startDate?: string | null;
  targetDate?: string | null;
};

async function updateMilestone({
  id,
  name,
  description,
  startDate,
  targetDate,
}: UpdateMilestoneRequest) {
  const response = await client.milestone[":id"].$put({
    param: { id },
    json: { name, description, startDate, targetDate },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as Milestone;
}

export default updateMilestone;
