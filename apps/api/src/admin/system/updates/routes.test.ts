import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { ApiError } from "../../../errors/api-error";

const {
  getUserAccessMock,
  fetchLatestGithubReleaseMock,
  getSelfUpdateStatusMock,
  triggerSelfUpdateMock,
  recordAdminActionMock,
  readAppVersionMock,
} = vi.hoisted(() => ({
  getUserAccessMock: vi.fn(),
  fetchLatestGithubReleaseMock: vi.fn(),
  getSelfUpdateStatusMock: vi.fn(),
  triggerSelfUpdateMock: vi.fn(),
  recordAdminActionMock: vi.fn(),
  readAppVersionMock: vi.fn(),
}));

vi.mock("../../roles/get-instance-access", () => ({
  getUserAccess: getUserAccessMock,
}));

vi.mock("./github-releases", () => ({
  fetchLatestGithubRelease: fetchLatestGithubReleaseMock,
}));

vi.mock("./updater-client", () => ({
  getSelfUpdateStatus: getSelfUpdateStatusMock,
  triggerSelfUpdate: triggerSelfUpdateMock,
}));

vi.mock("../../audit/record-admin-action", () => ({
  recordAdminAction: recordAdminActionMock,
}));

vi.mock("../../../app-version", () => ({
  readAppVersion: readAppVersionMock,
}));

import adminUpdateRoutes from "./routes";

function createTestApp(authMode: "session" | "apikey" = "session") {
  const app = new Hono<{
    Variables: {
      user: { id: string; email: string; name: string };
      session: { id: string } | null;
      apiKey: { id: string } | null;
    };
  }>();

  app.onError((err, c) => {
    if (err instanceof ApiError) {
      return c.json({ code: err.code, message: err.message }, err.status);
    }
    if (err instanceof HTTPException) {
      return c.json({ error: err.message }, err.status);
    }
    return c.json({ error: err.message }, 500);
  });

  app.use("*", async (c, next) => {
    c.set("user", { id: "user-1", email: "admin@test.local", name: "Admin" });
    c.set("session", authMode === "session" ? { id: "session-1" } : null);
    c.set("apiKey", authMode === "apikey" ? { id: "key-1" } : null);
    await next();
  });

  app.route("/updates", adminUpdateRoutes);
  return app;
}

describe("admin system update routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readAppVersionMock.mockReturnValue("0.1.0");
    fetchLatestGithubReleaseMock.mockResolvedValue({
      repository: "Instituto-AMA/kaneo",
      checkedAt: "2026-12-04T19:00:00.000Z",
      errorCode: null,
      release: {
        version: "0.2.0",
        tagName: "v0.2.0",
        name: "Kaneo v0.2.0",
        notes: "### Features\n- New self-updater",
        publishedAt: "2026-12-04T18:50:00.000Z",
        htmlUrl: "https://github.com/Instituto-AMA/kaneo/releases/tag/v0.2.0",
      },
    });
    getSelfUpdateStatusMock.mockResolvedValue({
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
    });
    triggerSelfUpdateMock.mockResolvedValue({
      configured: true,
      reachable: true,
      mode: "swarm",
      status: "pulling",
      targetVersion: "0.2.0",
      startedAt: "2026-12-04T19:01:00.000Z",
      completedAt: null,
      phaseDetail: "Queued update to v0.2.0",
      error: null,
      errorCode: null,
    });
    recordAdminActionMock.mockResolvedValue(undefined);
  });

  it("returns 403 for non-admin users on GET and POST /apply", async () => {
    getUserAccessMock.mockResolvedValue({ permissions: [] });
    const app = createTestApp();

    const getRes = await app.request("/updates");
    expect(getRes.status).toBe(403);

    const postRes = await app.request("/updates/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: "0.2.0" }),
    });
    expect(postRes.status).toBe(403);
  });

  it("returns 200 on GET /updates?refresh=1 for admins with system:read", async () => {
    getUserAccessMock.mockResolvedValue({ permissions: ["system:read"] });
    const app = createTestApp();

    const res = await app.request("/updates?refresh=1");
    expect(res.status).toBe(200);
    expect(fetchLatestGithubReleaseMock).toHaveBeenCalledWith({
      forceRefresh: true,
    });

    const body = (await res.json()) as {
      currentVersion: string;
      updateAvailable: boolean;
      latestRelease: { version: string };
    };
    expect(body.currentVersion).toBe("0.1.0");
    expect(body.updateAvailable).toBe(true);
    expect(body.latestRelease.version).toBe("0.2.0");
  });

  it("rejects versions older than current or not matching an available GitHub release", async () => {
    getUserAccessMock.mockResolvedValue({
      permissions: ["system:read", "instance:settings"],
    });
    const app = createTestApp();

    const olderRes = await app.request("/updates/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: "0.0.9" }),
    });
    expect(olderRes.status).toBe(409);

    const unknownRes = await app.request("/updates/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: "9.9.9" }),
    });
    expect(unknownRes.status).toBe(409);
    expect(triggerSelfUpdateMock).not.toHaveBeenCalled();
  });

  it("starts update and records audit log on valid POST /updates/apply", async () => {
    getUserAccessMock.mockResolvedValue({
      permissions: ["system:read", "instance:settings"],
    });
    const app = createTestApp();

    const res = await app.request("/updates/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: "v0.2.0" }),
    });

    expect(res.status).toBe(202);
    expect(triggerSelfUpdateMock).toHaveBeenCalledWith("0.2.0");
    expect(recordAdminActionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: "user-1",
        action: "system.update_started",
        targetType: "instance",
        targetLabel: "v0.2.0",
      }),
    );
  });
});
