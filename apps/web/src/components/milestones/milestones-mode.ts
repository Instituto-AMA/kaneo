export type MilestonesMode = "list" | "timeline";

export function parseMilestonesMode(
  value: unknown,
): MilestonesMode | undefined {
  return value === "list" || value === "timeline" ? value : undefined;
}
