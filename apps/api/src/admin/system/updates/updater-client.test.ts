import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { getSelfUpdateStatus, triggerSelfUpdate } from "./updater-client";

describe("updater-client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports unconfigured when KANEO_UPDATER_URL or token is missing", async () => {
    vi.stubEnv("KANEO_UPDATER_URL", "");
    vi.stubEnv("KANEO_UPDATER_TOKEN", "");
    const status = await getSelfUpdateStatus();
    expect(status.configured).toBe(false);
    expect(status.reachable).toBe(false);
    expect(status.status).toBe("idle");
    expect(status.phaseDetail).toBeNull();
  });

  it("reads status cleanly when updater responds", async () => {
    vi.stubEnv("KANEO_UPDATER_URL", "http://updater.internal:8787");
    vi.stubEnv("KANEO_UPDATER_TOKEN", "test-token-value-1234567890");
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mode: "swarm",
          status: "verifying",
          targetVersion: "0.2.0",
          startedAt: "2026-12-04T15:00:00Z",
          completedAt: null,
          phaseDetail: "Waiting for healthcheck",
          error: null,
        }),
        { status: 200 },
      ),
    );

    const status = await getSelfUpdateStatus(mockFetch);
    expect(status.configured).toBe(true);
    expect(status.reachable).toBe(true);
    expect(status.mode).toBe("swarm");
    expect(status.status).toBe("verifying");
    expect(status.targetVersion).toBe("0.2.0");
    expect(status.phaseDetail).toBe("Waiting for healthcheck");
  });

  it("triggers POST /update and maps conflicts to 409", async () => {
    vi.stubEnv("KANEO_UPDATER_URL", "http://updater.internal:8787");
    vi.stubEnv("KANEO_UPDATER_TOKEN", "test-token-value-1234567890");
    const mockConflict = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Already running" }), {
        status: 409,
      }),
    );
    await expect(
      triggerSelfUpdate("0.2.0", mockConflict),
    ).rejects.toMatchObject({
      status: 409,
    });

    const mockAccepted = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mode: "swarm",
          status: "pulling",
          targetVersion: "0.2.0",
          startedAt: "2026-12-04T15:01:00Z",
          completedAt: null,
          phaseDetail: "Queued update",
          error: null,
        }),
        { status: 202 },
      ),
    );
    const applied = await triggerSelfUpdate("0.2.0", mockAccepted);
    expect(applied.status).toBe("pulling");
    expect(applied.targetVersion).toBe("0.2.0");
    expect(applied.phaseDetail).toBe("Queued update");
  });
});
