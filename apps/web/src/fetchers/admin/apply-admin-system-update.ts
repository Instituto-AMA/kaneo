import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function applyAdminSystemUpdate(version: string) {
  const response = await client.admin.system.updates.apply.$post({
    json: { version },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
