import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";

export const DEFAULT_KANEO_GITHUB_REPO = "Instituto-AMA/kaneo";

const ACTIVE_PHASES = new Set(["pulling", "starting", "verifying"]);

export function isSelfUpdateActive(
  updates: AdminSystemUpdates | undefined,
): boolean {
  return Boolean(
    updates?.selfUpdate && ACTIVE_PHASES.has(updates.selfUpdate.status),
  );
}

/**
 * True only when the updater reports a completed rollout whose target version
 * has not yet been loaded by the currently running browser bundle/API response.
 */
export function isRolloutPendingReload(
  updates: AdminSystemUpdates | undefined,
): boolean {
  const selfUpdate = updates?.selfUpdate;
  if (!selfUpdate || selfUpdate.status !== "completed") return false;
  if (!selfUpdate.targetVersion) return false;
  if (!updates?.currentVersion) return false;
  return updates.currentVersion !== selfUpdate.targetVersion;
}
