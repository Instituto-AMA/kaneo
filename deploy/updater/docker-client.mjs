import http from "node:http";

/**
 * Creates a minimal HTTP client over the Docker Engine Unix socket.
 */
export function createDockerSocketClient(socketPath = "/var/run/docker.sock") {
  function request({
    method = "GET",
    path,
    body,
    headers = {},
    timeoutMs = 15_000,
  }) {
    return new Promise((resolve, reject) => {
      const payload =
        body === undefined
          ? undefined
          : typeof body === "string"
            ? body
            : JSON.stringify(body);

      const req = http.request(
        {
          socketPath,
          path,
          method,
          headers: {
            Host: "docker",
            ...(payload !== undefined
              ? {
                  "Content-Type": "application/json",
                  "Content-Length": Buffer.byteLength(payload),
                }
              : {}),
            ...headers,
          },
        },
        (res) => {
          const chunks = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            resolve({ status: res.statusCode ?? 500, body: text });
          });
        },
      );

      req.setTimeout(timeoutMs, () => {
        req.destroy(
          new Error(`Docker socket request timed out: ${method} ${path}`),
        );
      });
      req.on("error", reject);

      if (payload !== undefined) {
        req.write(payload);
      }
      req.end();
    });
  }

  return {
    request,
    async getJson(path) {
      const res = await request({ method: "GET", path });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(
          `Docker GET ${path} failed (${res.status}): ${res.body}`,
        );
      }
      return res.body ? JSON.parse(res.body) : null;
    },
    async postJson(path, body, headers = {}, timeoutMs = 60_000) {
      const res = await request({
        method: "POST",
        path,
        body,
        headers,
        timeoutMs,
      });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(
          `Docker POST ${path} failed (${res.status}): ${res.body}`,
        );
      }
      return res.body ? JSON.parse(res.body) : null;
    },
  };
}

export async function detectUpdaterMode(docker) {
  const info = await docker.getJson("/info");
  const localState = info?.Swarm?.LocalNodeState;
  const controlAvailable = Boolean(info?.Swarm?.ControlAvailable);
  if (localState === "active" && controlAvailable) {
    return "swarm";
  }
  return "compose";
}

export async function pullDockerImage({
  docker,
  repository,
  tag,
  registryAuth,
}) {
  const query = new URLSearchParams({ fromImage: repository, tag });
  const headers = registryAuth ? { "X-Registry-Auth": registryAuth } : {};
  const res = await docker.request({
    method: "POST",
    path: `/images/create?${query.toString()}`,
    headers,
    timeoutMs: 10 * 60 * 1000,
  });

  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Image pull failed (${res.status}): ${res.body}`);
  }

  // Docker streams newline-delimited JSON objects during image pulls; surface
  // stream-level errors even when the HTTP status code was 200.
  for (const line of res.body.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const event = JSON.parse(trimmed);
      if (event.error || event.errorDetail?.message) {
        throw new Error(event.errorDetail?.message || event.error);
      }
    } catch (error) {
      if (error instanceof SyntaxError) continue;
      throw error;
    }
  }
}
