import assert from "node:assert/strict";
import test from "node:test";
import { buildImageReference, parseReleaseVersion } from "./semver.mjs";
import { createUpdaterApp, isAuthorized } from "./server.mjs";

test("parseReleaseVersion accepts strict SemVer and rejects injection payloads", () => {
  assert.deepEqual(parseReleaseVersion("0.2.0"), {
    version: "0.2.0",
    tag: "0.2.0",
  });
  assert.deepEqual(parseReleaseVersion("v1.12.3"), {
    version: "1.12.3",
    tag: "1.12.3",
  });

  for (const invalid of [
    "",
    "latest",
    "0.2.0-rc.1",
    "0.2.0; rm -rf /",
    "0.2.0@sha256:deadbeef",
    "01.2.3",
    "../evil",
    "0.2.0\n",
  ]) {
    assert.equal(
      parseReleaseVersion(invalid),
      null,
      `should reject ${invalid}`,
    );
  }

  assert.equal(
    buildImageReference("ghcr.io/Instituto-AMA/kaneo", "v0.2.0"),
    "ghcr.io/instituto-ama/kaneo:0.2.0",
  );
  assert.throws(() =>
    buildImageReference("ghcr.io/instituto-ama/kaneo", "latest"),
  );
});

test("updater enforces bearer auth and completes a simulated Swarm start-first rollout", async () => {
  const calls = [];
  let inspectCount = 0;

  const mockDocker = {
    async request(req) {
      calls.push(req);
      return { status: 200, body: JSON.stringify({ status: "Downloaded" }) };
    },
    async getJson(path) {
      calls.push({ method: "GET", path });
      if (path === "/services/kaneo") {
        inspectCount += 1;
        return {
          Version: { Index: 42 },
          Spec: {
            TaskTemplate: {
              ForceUpdate: 1,
              ContainerSpec: { Image: "ghcr.io/instituto-ama/kaneo:0.1.0" },
            },
            UpdateConfig: { Parallelism: 1, FailureAction: "rollback" },
          },
          UpdateStatus:
            inspectCount >= 3
              ? { State: "completed", Message: "update completed" }
              : { State: "updating", Message: "update in progress" },
        };
      }
      if (path.startsWith("/tasks?")) {
        return [
          {
            DesiredState: "running",
            Spec: {
              ContainerSpec: { Image: "ghcr.io/instituto-ama/kaneo:0.2.0" },
            },
            Status: { State: "running" },
          },
        ];
      }
      throw new Error(`Unexpected GET ${path}`);
    },
    async postJson(path, body) {
      calls.push({ method: "POST", path, body });
      return {};
    },
  };

  assert.equal(
    isAuthorized("Bearer secret-token-1234", "secret-token-1234"),
    true,
  );
  assert.equal(isAuthorized("Bearer wrong", "secret-token-1234"), false);

  const { server } = createUpdaterApp({
    token: "secret-token-1234",
    mode: "swarm",
    serviceName: "kaneo",
    pollIntervalMs: 10,
    docker: mockDocker,
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/health`).then((r) => r.json());
    assert.deepEqual(health, { ok: true, mode: "swarm" });

    const unauth = await fetch(`${base}/status`);
    assert.equal(unauth.status, 401);

    const badTag = await fetch(`${base}/update`, {
      method: "POST",
      headers: {
        Authorization: "Bearer secret-token-1234",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ version: "latest" }),
    });
    assert.equal(badTag.status, 400);

    const started = await fetch(`${base}/update`, {
      method: "POST",
      headers: {
        Authorization: "Bearer secret-token-1234",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ version: "0.2.0" }),
    });
    assert.equal(started.status, 202);

    let status;
    for (let i = 0; i < 30; i += 1) {
      await new Promise((r) => setTimeout(r, 20));
      status = await fetch(`${base}/status`, {
        headers: { Authorization: "Bearer secret-token-1234" },
      }).then((r) => r.json());
      if (status.status === "completed") break;
    }

    assert.equal(status.status, "completed");
    assert.equal(status.targetVersion, "0.2.0");
    assert.equal(status.phaseDetail, "Updated to v0.2.0");

    const serviceUpdate = calls.find((c) =>
      c.path?.startsWith("/services/kaneo/update?version=42"),
    );
    assert.ok(serviceUpdate, "should call Swarm service update");
    assert.equal(
      serviceUpdate.body.TaskTemplate.ContainerSpec.Image,
      "ghcr.io/instituto-ama/kaneo:0.2.0",
    );
    assert.equal(serviceUpdate.body.UpdateConfig.Order, "start-first");
  } finally {
    server.close();
  }
});

test("updater performs Compose rolling swap using Compose service label and preserves old container on healthcheck timeout", async () => {
  async function runComposeCase({ replacementHealthy }) {
    const calls = [];
    const mockDocker = {
      async request(req) {
        calls.push(req);
        return { status: 200, body: JSON.stringify({ status: "Downloaded" }) };
      },
      async getJson(path) {
        calls.push({ method: "GET", path });
        if (path === "/containers/json?all=true") {
          return [
            {
              Id: "old-id",
              Names: ["/myproject-kaneo-1"],
              State: "running",
              Labels: { "com.docker.compose.service": "kaneo" },
            },
          ];
        }
        if (path === "/containers/old-id/json") {
          return {
            Id: "old-id",
            Name: "/myproject-kaneo-1",
            Config: {
              Env: ["NODE_ENV=production"],
              Labels: { "com.docker.compose.service": "kaneo" },
            },
            HostConfig: {},
            NetworkSettings: {
              Networks: {
                "kaneo-net": { Aliases: ["kaneo"] },
              },
            },
          };
        }
        if (path === "/containers/new-id/json") {
          return {
            Id: "new-id",
            State: {
              Running: true,
              Health: { Status: replacementHealthy ? "healthy" : "starting" },
            },
          };
        }
        throw new Error(`Unexpected GET ${path}`);
      },
      async postJson(path, body) {
        calls.push({ method: "POST", path, body });
        if (path.startsWith("/containers/create?")) {
          return { Id: "new-id" };
        }
        return {};
      },
    };

    const { server } = createUpdaterApp({
      token: "secret-token-1234",
      mode: "compose",
      containerName: "kaneo",
      healthTimeoutMs: 60,
      healthPollMs: 15,
      docker: mockDocker,
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      const started = await fetch(`${base}/update`, {
        method: "POST",
        headers: {
          Authorization: "Bearer secret-token-1234",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ version: "0.2.0" }),
      });
      assert.equal(started.status, 202);

      let status;
      for (let i = 0; i < 40; i += 1) {
        await new Promise((r) => setTimeout(r, 15));
        status = await fetch(`${base}/status`, {
          headers: { Authorization: "Bearer secret-token-1234" },
        }).then((r) => r.json());
        if (status.status === "completed" || status.status === "failed") break;
      }
      return { status, calls };
    } finally {
      server.close();
    }
  }

  const ok = await runComposeCase({ replacementHealthy: true });
  assert.equal(ok.status.status, "completed");
  assert.ok(
    ok.calls.some((c) => c.path === "/networks/kaneo-net/connect"),
    "connects replacement container to user network",
  );
  assert.ok(
    ok.calls.some((c) => c.path === "/containers/old-id/stop?t=15"),
    "stops old container only after replacement is healthy",
  );
  assert.ok(
    ok.calls.some(
      (c) => c.path === "/containers/new-id/rename?name=myproject-kaneo-1",
    ),
    "renames healthy replacement back to original Compose name",
  );

  const timedOut = await runComposeCase({ replacementHealthy: false });
  assert.equal(timedOut.status.status, "failed");
  assert.match(timedOut.status.error, /Timed out waiting for replacement/);
  assert.equal(
    timedOut.calls.some((c) => c.path?.includes("/containers/old-id/stop")),
    false,
    "must NEVER stop old healthy container when replacement times out",
  );
  assert.equal(
    timedOut.calls.some(
      (c) => c.method === "DELETE" && c.path === "/containers/old-id",
    ),
    false,
    "must NEVER delete old healthy container when replacement times out",
  );
  assert.ok(
    timedOut.calls.some(
      (c) =>
        c.method === "DELETE" && c.path === "/containers/new-id?force=true",
    ),
    "cleans up unhealthy replacement container on timeout",
  );
});
