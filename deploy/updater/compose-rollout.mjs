const BUILTIN_NETWORKS = new Set(["bridge", "host", "none"]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesComposeContainer(container, targetName) {
  const composeService = container?.Labels?.["com.docker.compose.service"];
  if (composeService === targetName) {
    return true;
  }
  const pattern = new RegExp(
    `^/(?:.+[-_])?${escapeRegExp(targetName)}(?:[-_]\\d+)?$`,
  );
  return Boolean(container?.Names?.some((name) => pattern.test(name)));
}

async function connectUserNetworks(docker, containerId, networks) {
  for (const [netName, netConfig] of networks) {
    if (BUILTIN_NETWORKS.has(netName)) continue;
    await docker.postJson(`/networks/${encodeURIComponent(netName)}/connect`, {
      Container: containerId,
      EndpointConfig: { Aliases: netConfig?.Aliases },
    });
  }
}

async function stopAndRemoveContainer(docker, containerId, stopTimeoutSeconds) {
  await docker.postJson(
    `/containers/${containerId}/stop?t=${stopTimeoutSeconds}`,
    undefined,
  );
  await docker.request({
    method: "DELETE",
    path: `/containers/${containerId}`,
  });
}

async function cleanupFailedReplacement(docker, containerId) {
  try {
    await docker.postJson(`/containers/${containerId}/stop?t=5`, undefined);
  } catch {
    // Container may already have exited.
  }
  try {
    await docker.request({
      method: "DELETE",
      path: `/containers/${containerId}?force=true`,
    });
  } catch {
    // Best-effort cleanup so the healthy old container stays untouched.
  }
}

export async function performComposeRollingSwap({
  docker,
  containerName,
  imageRef,
  onPhase,
  healthTimeoutMs = 90_000,
  healthPollMs = 1_500,
}) {
  const containers = await docker.getJson("/containers/json?all=true");
  const list = Array.isArray(containers) ? containers : [];
  const currentSummary =
    list.find(
      (item) =>
        item?.Labels?.["com.docker.compose.service"] === containerName &&
        item?.State === "running",
    ) ??
    list.find(
      (item) =>
        item?.State === "running" &&
        matchesComposeContainer(item, containerName),
    ) ??
    list.find((item) => matchesComposeContainer(item, containerName));

  if (!currentSummary?.Id) {
    throw new Error(`Container matching '${containerName}' not found`);
  }

  const inspected = await docker.getJson(
    `/containers/${currentSummary.Id}/json`,
  );
  const oldName = inspected.Name.replace(/^\//, "");
  const tempName = `${oldName}-next-${Date.now()}`;

  onPhase?.("starting", `Creating replacement container ${tempName}`);

  const nextHostConfig = structuredClone(inspected.HostConfig ?? {});
  const hasPublishedPorts =
    nextHostConfig.PortBindings &&
    Object.keys(nextHostConfig.PortBindings).length > 0;
  const hostPortBackup = nextHostConfig.PortBindings;
  if (hasPublishedPorts) {
    nextHostConfig.PortBindings = {};
  }

  const createPayload = {
    Image: imageRef,
    Env: inspected.Config?.Env ?? [],
    Labels: inspected.Config?.Labels ?? {},
    ExposedPorts: inspected.Config?.ExposedPorts,
    Healthcheck: inspected.Config?.Healthcheck,
    HostConfig: nextHostConfig,
  };

  const created = await docker.postJson(
    `/containers/create?name=${encodeURIComponent(tempName)}`,
    createPayload,
  );

  const networks = Object.entries(inspected.NetworkSettings?.Networks ?? {});
  let replacementReady = false;

  try {
    await connectUserNetworks(docker, created.Id, networks);
    await docker.postJson(`/containers/${created.Id}/start`, undefined);

    onPhase?.("verifying", "Waiting for replacement container healthcheck");
    const deadline = Date.now() + healthTimeoutMs;
    while (Date.now() < deadline) {
      const statusInfo = await docker.getJson(`/containers/${created.Id}/json`);
      const health = statusInfo?.State?.Health?.Status;
      if (
        health === "healthy" ||
        (!statusInfo?.State?.Health && statusInfo?.State?.Running)
      ) {
        replacementReady = true;
        break;
      }
      if (!statusInfo?.State?.Running) {
        throw new Error("Replacement container exited before becoming healthy");
      }
      await new Promise((r) => setTimeout(r, healthPollMs));
    }

    if (!replacementReady) {
      throw new Error(
        "Timed out waiting for replacement container to become healthy",
      );
    }
  } catch (error) {
    await cleanupFailedReplacement(docker, created.Id);
    throw error;
  }

  if (hasPublishedPorts) {
    await stopAndRemoveContainer(docker, currentSummary.Id, 15);
    await stopAndRemoveContainer(docker, created.Id, 10);

    const finalPayload = {
      ...createPayload,
      HostConfig: { ...nextHostConfig, PortBindings: hostPortBackup },
    };
    const finalCreated = await docker.postJson(
      `/containers/create?name=${encodeURIComponent(oldName)}`,
      finalPayload,
    );
    await connectUserNetworks(docker, finalCreated.Id, networks);
    await docker.postJson(`/containers/${finalCreated.Id}/start`, undefined);
  } else {
    await stopAndRemoveContainer(docker, currentSummary.Id, 15);
    await docker.postJson(
      `/containers/${created.Id}/rename?name=${encodeURIComponent(oldName)}`,
      undefined,
    );
  }
}
