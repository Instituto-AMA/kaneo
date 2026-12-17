import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type AdminSystemUpdates,
  getAdminSystemUpdates,
  type SelfUpdatePhase,
} from "@/fetchers/admin/get-admin-system-updates";
import { getHealth } from "@/fetchers/get-health";
import {
  ACTIVE_PHASE_RANK,
  acquireUpdateModalPollLock,
  isActivePhase,
  isFailurePhase,
  isRolloutPendingReload,
  isSelfUpdateActive,
} from "@/hooks/queries/admin/self-update-state";
import { ADMIN_SYSTEM_UPDATES_QUERY_KEY } from "@/hooks/queries/admin/use-admin-system-updates";

const POLL_MS = 1_500;
const AUTO_RELOAD_SECONDS = 3;
// When the updater sidecar is unreachable or reset after container replacement,
// require two consecutive /api/health matches to avoid reloading mid-drain.
const FALLBACK_HEALTH_MATCHES = 2;
// Safety cap if the updater remains stuck in an active phase while the new
// replica is consistently serving every /api/health probe.
const ACTIVE_UPDATER_HEALTH_MATCHES = 4;

type RolloutSnapshot = {
  targetVersion: string;
  phase: SelfUpdatePhase;
  phaseDetail: string | null;
  error: string | null;
  startedAt: string | null;
  updaterCompleted: boolean;
  completed: boolean;
};

type UseServerUpdateWatcherOptions = {
  enabled?: boolean;
};

type UseServerUpdateWatcherResult = {
  isRollingOut: boolean;
  isCompleted: boolean;
  isFailure: boolean;
  targetVersion: string | null;
  phase: SelfUpdatePhase | null;
  phaseDetail: string | null;
  error: string | null;
  elapsedSeconds: number;
  reloadCountdown: number | null;
  cancelAutoReload: () => void;
  reloadNow: () => void;
};

function advanceSnapshot(
  current: RolloutSnapshot,
  incoming: AdminSystemUpdates["selfUpdate"],
): RolloutSnapshot {
  if (!incoming.reachable) return current;
  if (
    incoming.targetVersion &&
    incoming.targetVersion !== current.targetVersion
  ) {
    return current;
  }

  if (isFailurePhase(incoming.status)) {
    return {
      ...current,
      phase: incoming.status,
      phaseDetail: incoming.phaseDetail ?? current.phaseDetail,
      error: incoming.error ?? current.error,
      completed: false,
    };
  }

  if (incoming.status === "completed") {
    return {
      ...current,
      phase: current.completed ? "completed" : "verifying",
      phaseDetail: incoming.phaseDetail ?? current.phaseDetail,
      startedAt: current.startedAt ?? incoming.startedAt,
      updaterCompleted: true,
    };
  }

  if (isActivePhase(incoming.status)) {
    const currentRank = ACTIVE_PHASE_RANK[current.phase] ?? -1;
    const nextRank = ACTIVE_PHASE_RANK[incoming.status] ?? -1;
    const phaseAdvanced = nextRank > currentRank;
    const nextPhase = phaseAdvanced ? incoming.status : current.phase;
    return {
      ...current,
      phase: nextPhase,
      phaseDetail:
        incoming.phaseDetail ?? (phaseAdvanced ? null : current.phaseDetail),
      error: null,
      startedAt: current.startedAt ?? incoming.startedAt,
    };
  }

  // Ignore transient `idle` while a rollout session is locked.
  return current;
}

export function useServerUpdateWatcher(
  updates: AdminSystemUpdates | undefined,
  options?: UseServerUpdateWatcherOptions,
): UseServerUpdateWatcherResult {
  const enabled = options?.enabled ?? true;
  const queryClient = useQueryClient();

  const [snapshot, setSnapshot] = useState<RolloutSnapshot | null>(() => {
    if (!enabled) return null;
    const selfUpdate = updates?.selfUpdate;
    if (isSelfUpdateActive(updates) && selfUpdate?.targetVersion) {
      return {
        targetVersion: selfUpdate.targetVersion,
        phase: selfUpdate.status,
        phaseDetail: selfUpdate.phaseDetail,
        error: null,
        startedAt: selfUpdate.startedAt,
        updaterCompleted: false,
        completed: false,
      };
    }
    if (isRolloutPendingReload(updates) && selfUpdate?.targetVersion) {
      return {
        targetVersion: selfUpdate.targetVersion,
        phase: "completed",
        phaseDetail: selfUpdate.phaseDetail,
        error: null,
        startedAt: selfUpdate.startedAt,
        updaterCompleted: true,
        completed: true,
      };
    }
    return null;
  });

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reloadCountdown, setReloadCountdown] = useState<number | null>(null);
  const [autoReloadCancelled, setAutoReloadCancelled] = useState(false);

  const snapshotRef = useRef<RolloutSnapshot | null>(snapshot);
  snapshotRef.current = snapshot;

  // Reset local rollout snapshot cleanly when the modal closes.
  useEffect(() => {
    if (!enabled) {
      setSnapshot(null);
      setElapsedSeconds(0);
      setReloadCountdown(null);
      setAutoReloadCancelled(false);
    }
  }, [enabled]);

  // Synchronize incoming server updates into the sticky modal snapshot without
  // ever regressing an active rollout back to release notes or idle.
  useEffect(() => {
    if (!enabled) return;

    const selfUpdate = updates?.selfUpdate;

    setSnapshot((prev) => {
      if (prev) {
        if (prev.completed) return prev;
        if (isFailurePhase(prev.phase)) {
          if (
            selfUpdate &&
            isActivePhase(selfUpdate.status) &&
            selfUpdate.targetVersion
          ) {
            return {
              targetVersion: selfUpdate.targetVersion,
              phase: selfUpdate.status,
              phaseDetail: selfUpdate.phaseDetail,
              error: null,
              startedAt: selfUpdate.startedAt ?? new Date().toISOString(),
              updaterCompleted: false,
              completed: false,
            };
          }
          return prev;
        }
        if (selfUpdate) return advanceSnapshot(prev, selfUpdate);
        return prev;
      }

      if (isSelfUpdateActive(updates) && selfUpdate?.targetVersion) {
        return {
          targetVersion: selfUpdate.targetVersion,
          phase: selfUpdate.status,
          phaseDetail: selfUpdate.phaseDetail,
          error: null,
          startedAt: selfUpdate.startedAt ?? new Date().toISOString(),
          updaterCompleted: false,
          completed: false,
        };
      }

      if (isRolloutPendingReload(updates) && selfUpdate?.targetVersion) {
        return {
          targetVersion: selfUpdate.targetVersion,
          phase: "completed",
          phaseDetail: selfUpdate.phaseDetail,
          error: null,
          startedAt: selfUpdate.startedAt,
          updaterCompleted: true,
          completed: true,
        };
      }

      return null;
    });
  }, [enabled, updates]);

  const isCompleted = Boolean(enabled && snapshot?.completed);
  const isFailure = Boolean(
    enabled && snapshot && isFailurePhase(snapshot.phase),
  );
  const isRollingOut = Boolean(
    enabled && snapshot && !isCompleted && !isFailure,
  );
  const targetVersion = snapshot?.targetVersion ?? null;
  const startedAt = snapshot?.startedAt ?? null;

  // Elapsed timer runs smoothly while the rollout is active.
  useEffect(() => {
    if (!isRollingOut || !startedAt) {
      if (!isCompleted && !isFailure) setElapsedSeconds(0);
      return;
    }

    const startedMs = Date.parse(startedAt);
    const computeElapsed = () => {
      if (Number.isNaN(startedMs)) return 0;
      return Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
    };

    setElapsedSeconds(computeElapsed());
    const id = window.setInterval(() => {
      setElapsedSeconds(computeElapsed());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRollingOut, isCompleted, isFailure, startedAt]);

  // Hold background query polling while the open modal owns rollout soft-reloads
  // so surrounding sidebar/settings views never flicker during the deploy.
  useEffect(() => {
    if (!isRollingOut && !isCompleted) return;
    return acquireUpdateModalPollLock();
  }, [isRollingOut, isCompleted]);

  // Modal-only soft-reload loop: silently polls rollout status + /api/health
  // without mutating or invalidating global page caches until everything is done.
  useEffect(() => {
    if (!isRollingOut || !targetVersion) {
      return;
    }

    let cancelled = false;
    let inFlight = false;
    let consecutiveHealthMatches = 0;

    const probe = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;

      try {
        const [updatesResult, healthResult] = await Promise.allSettled([
          getAdminSystemUpdates(false),
          getHealth(),
        ]);
        if (cancelled) return;

        let updaterReachableActive = false;
        let updaterCompletedNow =
          snapshotRef.current?.updaterCompleted ?? false;
        let terminalFailure = false;

        if (updatesResult.status === "fulfilled" && updatesResult.value) {
          const freshUpdates = updatesResult.value;
          const incoming = freshUpdates.selfUpdate;
          if (incoming.reachable) {
            const matchesTarget =
              !incoming.targetVersion ||
              incoming.targetVersion === targetVersion;
            if (matchesTarget && isFailurePhase(incoming.status)) {
              terminalFailure = true;
              queryClient.setQueryData(
                ADMIN_SYSTEM_UPDATES_QUERY_KEY,
                freshUpdates,
              );
            } else if (matchesTarget && incoming.status === "completed") {
              updaterCompletedNow = true;
            } else if (matchesTarget && isActivePhase(incoming.status)) {
              updaterReachableActive = true;
            }
          }

          setSnapshot((prev) =>
            prev ? advanceSnapshot(prev, incoming) : prev,
          );
        }

        if (terminalFailure) return;

        const health =
          healthResult.status === "fulfilled" ? healthResult.value : null;
        const healthMatches =
          health?.version === targetVersion &&
          (!health.status || health.status === "ok");

        if (healthMatches) {
          consecutiveHealthMatches += 1;
        } else {
          consecutiveHealthMatches = 0;
        }

        const readyToReload =
          healthMatches &&
          (updaterCompletedNow ||
            (updaterReachableActive
              ? consecutiveHealthMatches >= ACTIVE_UPDATER_HEALTH_MATCHES
              : consecutiveHealthMatches >= FALLBACK_HEALTH_MATCHES));

        if (readyToReload) {
          setSnapshot((prev) =>
            prev
              ? {
                  ...prev,
                  phase: "completed",
                  updaterCompleted: true,
                  completed: true,
                }
              : prev,
          );
        } else if (healthMatches) {
          // New replica responded while rollout drains; show verifying smoothly.
          setSnapshot((prev) => {
            if (!prev || prev.completed || isFailurePhase(prev.phase)) {
              return prev;
            }
            const rank = ACTIVE_PHASE_RANK[prev.phase] ?? -1;
            if (rank >= (ACTIVE_PHASE_RANK.verifying ?? 2)) return prev;
            return { ...prev, phase: "verifying" };
          });
        }
      } finally {
        inFlight = false;
      }
    };

    void probe();
    const id = window.setInterval(() => {
      void probe();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isRollingOut, targetVersion, queryClient]);

  // Once everything is verified finished, perform a clean full-page hot reload
  // to load the brand new frontend bundle and API version.
  useEffect(() => {
    if (!isCompleted || autoReloadCancelled) {
      setReloadCountdown(null);
      return;
    }

    setReloadCountdown(AUTO_RELOAD_SECONDS);
    const id = window.setInterval(() => {
      setReloadCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(id);
          window.location.reload();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isCompleted, autoReloadCancelled]);

  const cancelAutoReload = useCallback(() => {
    setAutoReloadCancelled(true);
    setReloadCountdown(null);
  }, []);

  const reloadNow = useCallback(() => {
    window.location.reload();
  }, []);

  return {
    isRollingOut,
    isCompleted,
    isFailure,
    targetVersion,
    phase: snapshot?.phase ?? null,
    phaseDetail: snapshot?.phaseDetail ?? null,
    error: snapshot?.error ?? null,
    elapsedSeconds,
    reloadCountdown,
    cancelAutoReload,
    reloadNow,
  };
}
