import { describe, expect, it } from "vite-plus/test";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import {
  acquireUpdateModalPollLock,
  isRolloutPendingReload,
  isSelfUpdateActive,
  isUpdateModalControllingPoll,
  mergeSystemUpdates,
} from "./self-update-state";

function makeUpdates(
  overrides: Partial<AdminSystemUpdates> = {},
): AdminSystemUpdates {
  return {
    currentVersion: "0.2.0",
    repository: "Instituto-AMA/kaneo",
    checkedAt: "2026-12-16T23:00:00.000Z",
    releaseErrorCode: null,
    latestRelease: {
      version: "0.2.1",
      tagName: "v0.2.1",
      name: "Kaneo v0.2.1",
      notes: "Bug fixes",
      publishedAt: "2026-12-16T23:00:00.000Z",
      htmlUrl: "https://github.com/Instituto-AMA/kaneo/releases/tag/v0.2.1",
    },
    updateAvailable: true,
    selfUpdate: {
      configured: true,
      reachable: true,
      mode: "swarm",
      status: "idle",
      targetVersion: null,
      startedAt: null,
      completedAt: null,
      phaseDetail: null,
      error: null,
      errorCode: null,
    },
    ...overrides,
  };
}

describe("self-update-state", () => {
  it("preserves active rollout state across transient unreachable idle blips", () => {
    const active = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "verifying",
        targetVersion: "0.2.1",
        startedAt: "2026-12-16T23:01:00.000Z",
        completedAt: null,
        phaseDetail: "Waiting for healthcheck",
        error: null,
        errorCode: null,
      },
    });
    const transientTimeout = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: false,
        mode: null,
        status: "idle",
        targetVersion: null,
        startedAt: null,
        completedAt: null,
        phaseDetail: null,
        error: null,
        errorCode: "TIMEOUT",
      },
    });

    const merged = mergeSystemUpdates(active, transientTimeout);
    expect(isSelfUpdateActive(merged)).toBe(true);
    expect(merged.selfUpdate.status).toBe("verifying");
    expect(merged.selfUpdate.targetVersion).toBe("0.2.1");
    expect(merged.selfUpdate.phaseDetail).toBe("Waiting for healthcheck");
  });

  it("prevents active phase regression while allowing forward progress and terminal states", () => {
    const verifying = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "verifying",
        targetVersion: "0.2.1",
        startedAt: "2026-12-16T23:01:00.000Z",
        completedAt: null,
        phaseDetail: "Probing /api/health",
        error: null,
        errorCode: null,
      },
    });
    const staleStarting = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "starting",
        targetVersion: "0.2.1",
        startedAt: "2026-12-16T23:01:00.000Z",
        completedAt: null,
        phaseDetail: null,
        error: null,
        errorCode: null,
      },
    });
    const rolledBack = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "rolled_back",
        targetVersion: "0.2.1",
        startedAt: "2026-12-16T23:01:00.000Z",
        completedAt: "2026-12-16T23:02:00.000Z",
        phaseDetail: "Healthcheck failed",
        error: "Startup failed",
        errorCode: null,
      },
    });

    const mergedStale = mergeSystemUpdates(verifying, staleStarting);
    expect(mergedStale.selfUpdate.status).toBe("verifying");
    expect(mergedStale.selfUpdate.phaseDetail).toBe("Probing /api/health");

    const mergedFailure = mergeSystemUpdates(verifying, rolledBack);
    expect(mergedFailure.selfUpdate.status).toBe("rolled_back");
    expect(isRolloutPendingReload(mergedFailure)).toBe(false);
  });

  it("tracks active modal poll locks with idempotent release", () => {
    expect(isUpdateModalControllingPoll()).toBe(false);
    const releaseA = acquireUpdateModalPollLock();
    const releaseB = acquireUpdateModalPollLock();
    expect(isUpdateModalControllingPoll()).toBe(true);

    releaseA();
    releaseA();
    expect(isUpdateModalControllingPoll()).toBe(true);

    releaseB();
    expect(isUpdateModalControllingPoll()).toBe(false);
  });
});
