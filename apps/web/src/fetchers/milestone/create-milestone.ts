import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";
import type { Milestone, MilestoneCheckpointInput } from "@/types/milestone";

export type CreateMilestoneRequest = {
  projectId: string;
  name: string;
  description?: string | null;
  startDate?: string | null;
  targetDate?: string | null;
  checkpoints?: MilestoneCheckpointInput[];
  blockedBy?: string[];
};

async function createMilestone({
  projectId,
  name,
  description,
  startDate,
  targetDate,
  checkpoints,
  blockedBy,
}: CreateMilestoneRequest) {
  const response = await client.milestone.project[":projectId"].$post({
    param: { projectId },
    json: {
      name,
      description,
      startDate,
      targetDate,
      checkpoints,
      blockedBy,
    },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as Milestone;
}

export default createMilestone;
