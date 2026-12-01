import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";
import type { RoadmapProject } from "@/types/milestone";

async function getRoadmap({ workspaceId }: { workspaceId: string }) {
  const response =
    await client.milestone.workspace[":workspaceId"].roadmap.$get({
      param: { workspaceId },
    });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as RoadmapProject[];
}

export default getRoadmap;
