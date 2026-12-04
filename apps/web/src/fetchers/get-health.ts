import { resolveApiBaseUrl } from "@kaneo/libs";

export type HealthResponse = {
  status?: string;
  version?: string | null;
};

export async function getHealth(): Promise<HealthResponse | null> {
  const apiBase = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
  const response = await fetch(`${apiBase}/health`, {
    cache: "no-store",
    credentials: "include",
  });
  if (!response.ok) return null;
  return (await response.json()) as HealthResponse;
}
