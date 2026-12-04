import crypto from "node:crypto";
import http from "node:http";
import { performComposeRollingSwap } from "./compose-rollout.mjs";
import {
  createDockerSocketClient,
  detectUpdaterMode,
  pullDockerImage,
} from "./docker-client.mjs";
import { buildImageReference, parseReleaseVersion } from "./semver.mjs";
import {
  inspectSwarmRollout,
  triggerSwarmServiceUpdate,
} from "./swarm-rollout.mjs";

export function isAuthorized(headerValue, expectedToken) {
  if (!expectedToken || typeof headerValue !== "string") return false;
  const prefix = "Bearer ";
  if (!headerValue.startsWith(prefix)) return false;
  const candidate = Buffer.from(headerValue.slice(prefix.length));
  const expected = Buffer.from(expectedToken);
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function createUpdaterApp(options = {}) {
  const token = options.token ?? process.env.KANEO_UPDATER_TOKEN ?? "";
  const repository =
    options.repository ??
    process.env.UPDATER_IMAGE_REPOSITORY ??
    "ghcr.io/instituto-ama/kaneo";
  const configuredMode = options.mode ?? process.env.UPDATER_MODE ?? "auto";
  const serviceName =
    options.serviceName ?? process.env.UPDATER_SERVICE_NAME ?? "kaneo";
  const containerName =
    options.containerName ?? process.env.UPDATER_CONTAINER_NAME ?? "kaneo";
  const pollIntervalMs = options.pollIntervalMs ?? 2000;
  const maxMonitorMs = options.maxMonitorMs ?? 5 * 60 * 1000;
  const healthTimeoutMs = options.healthTimeoutMs ?? 90_000;
  const healthPollMs = options.healthPollMs ?? 1_500;
  const docker =
    options.docker ??
    createDockerSocketClient(
      options.socketPath ??
        process.env.DOCKER_SOCKET_PATH ??
        "/var/run/docker.sock",
    );

  let state = {
    status: "idle",
    mode: configuredMode === "auto" ? null : configuredMode,
    targetVersion: null,
    startedAt: null,
    completedAt: null,
    phaseDetail: null,
    error: null,
  };

  function setState(patch) {
    state = { ...state, ...patch };
  }

  async function resolveMode() {
    if (configuredMode === "swarm" || configuredMode === "compose") {
      return configuredMode;
    }
    const detected = await detectUpdaterMode(docker);
    setState({ mode: detected });
    return detected;
  }

  async function runUpdateJob(parsedVersion) {
    const imageRef = buildImageReference(repository, parsedVersion.version);
    try {
      const mode = await resolveMode();
      setState({
        status: "pulling",
        mode,
        targetVersion: parsedVersion.version,
        startedAt: new Date().toISOString(),
        completedAt: null,
        phaseDetail: `Pulling ${imageRef}`,
        error: null,
      });

      await pullDockerImage({
        docker,
        repository,
        tag: parsedVersion.tag,
        registryAuth: options.registryAuth ?? process.env.REGISTRY_AUTH_BASE64,
      });

      if (mode === "swarm") {
        setState({
          status: "starting",
          phaseDetail: `Updating Swarm service '${serviceName}' (start-first)`,
        });
        await triggerSwarmServiceUpdate({ docker, serviceName, imageRef });

        const deadline = Date.now() + maxMonitorMs;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, pollIntervalMs));
          const rollout = await inspectSwarmRollout({
            docker,
            serviceName,
            imageRef,
          });
          setState({ status: rollout.phase, phaseDetail: rollout.detail });

          if (rollout.phase === "completed") {
            setState({
              status: "completed",
              completedAt: new Date().toISOString(),
              phaseDetail: `Updated to v${parsedVersion.version}`,
            });
            return;
          }
          if (rollout.phase === "rolled_back" || rollout.phase === "failed") {
            setState({
              status: rollout.phase,
              completedAt: new Date().toISOString(),
              error: rollout.detail,
            });
            return;
          }
        }
        throw new Error(
          "Timed out waiting for Swarm rolling update to converge",
        );
      }

      await performComposeRollingSwap({
        docker,
        containerName,
        imageRef,
        healthTimeoutMs,
        healthPollMs,
        onPhase: (phase, detail) =>
          setState({ status: phase, phaseDetail: detail }),
      });

      setState({
        status: "completed",
        completedAt: new Date().toISOString(),
        phaseDetail: `Updated to v${parsedVersion.version}`,
      });
    } catch (error) {
      setState({
        status: "failed",
        completedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
      "Cache-Control": "no-store",
    });
    res.end(body);
  }

  async function handler(req, res) {
    const url = new URL(req.url || "/", "http://localhost");

    if (req.method === "GET" && url.pathname === "/health") {
      return sendJson(res, 200, {
        ok: true,
        mode: state.mode ?? configuredMode,
      });
    }

    if (!isAuthorized(req.headers.authorization, token)) {
      return sendJson(res, 401, { error: "Unauthorized" });
    }

    if (req.method === "GET" && url.pathname === "/status") {
      if (!state.mode && configuredMode === "auto") {
        try {
          await resolveMode();
        } catch {
          // Leave mode null when Docker socket is temporarily unreachable.
        }
      }
      return sendJson(res, 200, state);
    }

    if (req.method === "POST" && url.pathname === "/update") {
      if (
        state.status === "pulling" ||
        state.status === "starting" ||
        state.status === "verifying"
      ) {
        return sendJson(res, 409, {
          error: "An update is already in progress",
        });
      }

      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
        if (chunks.reduce((acc, c) => acc + c.length, 0) > 8192) {
          return sendJson(res, 413, { error: "Payload too large" });
        }
      }

      let parsedBody;
      try {
        parsedBody = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON payload" });
      }

      const parsedVersion = parseReleaseVersion(parsedBody.version);
      if (!parsedVersion) {
        return sendJson(res, 400, {
          error:
            "Invalid version: expected strict SemVer such as 0.2.0 or v0.2.0",
        });
      }

      setState({
        status: "pulling",
        targetVersion: parsedVersion.version,
        startedAt: new Date().toISOString(),
        completedAt: null,
        phaseDetail: `Queued update to v${parsedVersion.version}`,
        error: null,
      });

      void runUpdateJob(parsedVersion);
      return sendJson(res, 202, state);
    }

    return sendJson(res, 404, { error: "Not found" });
  }

  return {
    server: http.createServer((req, res) => {
      void handler(req, res);
    }),
    getState: () => ({ ...state }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.env.KANEO_UPDATER_TOKEN?.trim();
  if (!token || token.length < 16) {
    console.error(
      "KANEO_UPDATER_TOKEN must be set (minimum 16 characters) before starting kaneo-updater.",
    );
    process.exit(1);
  }

  const port = Number(process.env.KANEO_UPDATER_PORT || 8787);
  const host = process.env.KANEO_UPDATER_HOST || "0.0.0.0";
  const { server } = createUpdaterApp({ token });
  server.listen(port, host, () => {
    console.log(`kaneo-updater listening on http://${host}:${port}`);
  });
}
