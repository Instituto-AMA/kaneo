import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";
import type { MilestoneWithProgress } from "@/types/milestone";

async function getMilestones({ projectId }: { projectId: string }) {
  const response = await client.milestone.project[":projectId"].$get({
    param: { projectId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as MilestoneWithProgress[];
}

export default getMilestones;
