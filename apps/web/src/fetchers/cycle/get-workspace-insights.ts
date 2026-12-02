import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { WorkspaceInsightsResponse } from "@/types/cycle";

export type WorkspaceInsightsParams = {
  workspaceId: string;
  from?: string;
  to?: string;
  lastCycles?: number;
  projectIds?: string[];
};

async function getWorkspaceInsights({
  workspaceId,
  from,
  to,
  lastCycles,
  projectIds,
}: WorkspaceInsightsParams) {
  const response = await client.cycle.workspace[":workspaceId"].insights.$get({
    param: { workspaceId },
    query: {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(lastCycles ? { lastCycles: String(lastCycles) } : {}),
      ...(projectIds && projectIds.length > 0
        ? { projectIds: projectIds.join(",") }
        : {}),
    },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return (await response.json()) as unknown as WorkspaceInsightsResponse;
}

export default getWorkspaceInsights;
