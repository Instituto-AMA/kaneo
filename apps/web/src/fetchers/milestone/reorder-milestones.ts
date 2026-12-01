import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";
import type { Milestone } from "@/types/milestone";

export type ReorderMilestonesRequest = {
  projectId: string;
  milestones: { id: string; position: number }[];
};

async function reorderMilestones({
  projectId,
  milestones,
}: ReorderMilestonesRequest) {
  const response = await client.milestone.project[":projectId"].reorder.$put({
    param: { projectId },
    json: { milestones },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as Milestone[];
}

export default reorderMilestones;
