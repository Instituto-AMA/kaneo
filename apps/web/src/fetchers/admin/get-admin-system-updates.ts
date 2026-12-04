import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function getAdminSystemUpdates(refresh = false) {
  const response = await client.admin.system.updates.$get({
    query: refresh ? { refresh: "true" } : {},
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export type AdminSystemUpdates = Awaited<
  ReturnType<typeof getAdminSystemUpdates>
>;

export type SelfUpdatePhase = AdminSystemUpdates["selfUpdate"]["status"];
