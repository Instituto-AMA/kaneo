import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import { getHealth } from "@/fetchers/get-health";
import {
  isRolloutPendingReload,
  isSelfUpdateActive,
} from "@/hooks/queries/admin/self-update-state";
import { ADMIN_SYSTEM_UPDATES_QUERY_KEY } from "@/hooks/queries/admin/use-admin-system-updates";

const POLL_MS = 1_500;
const AUTO_RELOAD_SECONDS = 4;

type UseServerUpdateWatcherOptions = {
  enabled?: boolean;
};

type UseServerUpdateWatcherResult = {
  isCompleted: boolean;
  elapsedSeconds: number;
  reloadCountdown: number | null;
  cancelAutoReload: () => void;
  reloadNow: () => void;
};

export function useServerUpdateWatcher(
  updates: AdminSystemUpdates | undefined,
  options?: UseServerUpdateWatcherOptions,
): UseServerUpdateWatcherResult {
  const enabled = options?.enabled ?? true;
  const queryClient = useQueryClient();
  const selfUpdate = updates?.selfUpdate;
  const isActive = enabled && isSelfUpdateActive(updates);
  const pendingReload = enabled && isRolloutPendingReload(updates);
  const targetVersion = selfUpdate?.targetVersion ?? null;

  const [verifiedVersion, setVerifiedVersion] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reloadCountdown, setReloadCountdown] = useState<number | null>(null);
  const [autoReloadCancelled, setAutoReloadCancelled] = useState(false);

  const isCompleted = Boolean(
    enabled &&
    targetVersion &&
    (verifiedVersion === targetVersion || pendingReload),
  );

  // Elapsed timer while a rolling deploy is in progress.
  useEffect(() => {
    if (!isActive || !selfUpdate?.startedAt) {
      if (!isCompleted) setElapsedSeconds(0);
      return;
    }

    const startedMs = Date.parse(selfUpdate.startedAt);
    const computeElapsed = () => {
      if (Number.isNaN(startedMs)) return 0;
      return Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
    };

    setElapsedSeconds(computeElapsed());
    const id = window.setInterval(() => {
      setElapsedSeconds(computeElapsed());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isActive, isCompleted, selfUpdate?.startedAt]);

  // Poll /api/health to detect the exact instant the new replica serves traffic.
  useEffect(() => {
    if (!isActive || !targetVersion || verifiedVersion === targetVersion) {
      return;
    }

    let cancelled = false;

    const probe = async () => {
      try {
        const payload = await getHealth();
        if (!cancelled && payload?.version === targetVersion) {
          setVerifiedVersion(targetVersion);
          queryClient.setQueryData<AdminSystemUpdates>(
            ADMIN_SYSTEM_UPDATES_QUERY_KEY,
            (prev) =>
              prev
                ? {
                    ...prev,
                    currentVersion: targetVersion,
                    updateAvailable: false,
                    selfUpdate: {
                      ...prev.selfUpdate,
                      status: "completed",
                      completedAt: new Date().toISOString(),
                    },
                  }
                : prev,
          );
          void queryClient.invalidateQueries({
            queryKey: ["admin", "system"],
          });
        }
      } catch {
        // Brief connection resets during replica handoff are expected; retry next tick.
      }
    };

    const id = window.setInterval(() => {
      void probe();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isActive, targetVersion, verifiedVersion, queryClient]);

  // Smooth auto-reload countdown once the new replica is verified live.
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
    isCompleted,
    elapsedSeconds,
    reloadCountdown,
    cancelAutoReload,
    reloadNow,
  };
}
