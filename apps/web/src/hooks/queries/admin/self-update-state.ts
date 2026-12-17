import type {
  AdminSystemUpdates,
  SelfUpdatePhase,
} from "@/fetchers/admin/get-admin-system-updates";

export const DEFAULT_KANEO_GITHUB_REPO = "Instituto-AMA/kaneo";

const ACTIVE_PHASES = new Set<SelfUpdatePhase>([
  "pulling",
  "starting",
  "verifying",
]);

const FAILURE_PHASES = new Set<SelfUpdatePhase>(["failed", "rolled_back"]);

let activeUpdateModalCount = 0;

export function acquireUpdateModalPollLock(): () => void {
  activeUpdateModalCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeUpdateModalCount = Math.max(0, activeUpdateModalCount - 1);
  };
}

export function isUpdateModalControllingPoll(): boolean {
  return activeUpdateModalCount > 0;
}

export const ACTIVE_PHASE_RANK: Partial<Record<SelfUpdatePhase, number>> = {
  pulling: 0,
  starting: 1,
  verifying: 2,
  completed: 3,
};

export function isSelfUpdateActive(
  updates: AdminSystemUpdates | undefined,
): boolean {
  return Boolean(
    updates?.selfUpdate && ACTIVE_PHASES.has(updates.selfUpdate.status),
  );
}

export function isSelfUpdateFailure(
  updates: AdminSystemUpdates | undefined,
): boolean {
  return Boolean(
    updates?.selfUpdate && FAILURE_PHASES.has(updates.selfUpdate.status),
  );
}

export function isActivePhase(status: SelfUpdatePhase): boolean {
  return ACTIVE_PHASES.has(status);
}

export function isFailurePhase(status: SelfUpdatePhase): boolean {
  return FAILURE_PHASES.has(status);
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

/**
 * Prevents transient updater timeouts, container restarts, or load-balanced
 * replica handoffs from regressing an active rollout back to `idle` or an
 * earlier phase in the client cache.
 */
export function mergeSystemUpdates(
  previous: AdminSystemUpdates | undefined,
  incoming: AdminSystemUpdates,
): AdminSystemUpdates {
  if (!previous || !isSelfUpdateActive(previous)) {
    return incoming;
  }

  const prevUpdate = previous.selfUpdate;
  const nextUpdate = incoming.selfUpdate;

  // Updater temporarily unreachable during docker pull / container swap.
  if (!nextUpdate.reachable && nextUpdate.status === "idle") {
    return {
      ...incoming,
      selfUpdate: prevUpdate,
    };
  }

  // Same target rollout: keep monotonic forward phase progression.
  if (
    prevUpdate.targetVersion &&
    nextUpdate.targetVersion === prevUpdate.targetVersion
  ) {
    const prevRank = ACTIVE_PHASE_RANK[prevUpdate.status];
    const nextRank = ACTIVE_PHASE_RANK[nextUpdate.status];
    if (
      prevRank !== undefined &&
      nextRank !== undefined &&
      nextRank < prevRank
    ) {
      return {
        ...incoming,
        selfUpdate: {
          ...nextUpdate,
          status: prevUpdate.status,
          phaseDetail: nextUpdate.phaseDetail ?? prevUpdate.phaseDetail,
          startedAt: prevUpdate.startedAt ?? nextUpdate.startedAt,
        },
      };
    }
  }

  return incoming;
}
