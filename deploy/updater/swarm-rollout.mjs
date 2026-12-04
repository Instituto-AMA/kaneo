export async function triggerSwarmServiceUpdate({
  docker,
  serviceName,
  imageRef,
}) {
  const service = await docker.getJson(
    `/services/${encodeURIComponent(serviceName)}`,
  );
  const versionIndex = service?.Version?.Index;
  const spec = service?.Spec;
  if (typeof versionIndex !== "number" || !spec?.TaskTemplate?.ContainerSpec) {
    throw new Error(
      `Swarm service '${serviceName}' not found or missing ContainerSpec`,
    );
  }

  const nextSpec = structuredClone(spec);
  nextSpec.TaskTemplate.ContainerSpec.Image = imageRef;
  nextSpec.TaskTemplate.ForceUpdate =
    (nextSpec.TaskTemplate.ForceUpdate ?? 0) + 1;
  nextSpec.UpdateConfig = {
    Parallelism: 1,
    FailureAction: "rollback",
    Monitor: 120_000_000_000,
    MaxFailureRatio: 0,
    ...nextSpec.UpdateConfig,
    Order: "start-first",
  };

  await docker.postJson(
    `/services/${encodeURIComponent(serviceName)}/update?version=${versionIndex}`,
    nextSpec,
  );
}

export async function inspectSwarmRollout({ docker, serviceName, imageRef }) {
  const [service, tasks] = await Promise.all([
    docker.getJson(`/services/${encodeURIComponent(serviceName)}`),
    docker.getJson(
      `/tasks?filters=${encodeURIComponent(JSON.stringify({ service: [serviceName] }))}`,
    ),
  ]);

  const updateStatus = service?.UpdateStatus;
  const state = updateStatus?.State ?? "unknown";
  const runningTasks = (Array.isArray(tasks) ? tasks : []).filter(
    (task) => task.DesiredState === "running",
  );
  const hasTargetRunning = runningTasks.some(
    (task) =>
      task.Spec?.ContainerSpec?.Image?.startsWith(imageRef) &&
      task.Status?.State === "running",
  );

  if (state === "completed") {
    return {
      phase: "completed",
      detail: updateStatus?.Message || "Update converged",
    };
  }
  if (state.startsWith("rollback")) {
    return {
      phase: state === "rollback_completed" ? "rolled_back" : "verifying",
      detail: updateStatus?.Message || "Swarm rolled back to previous replica",
    };
  }
  if (state === "paused") {
    return {
      phase: "failed",
      detail: updateStatus?.Message || "Swarm update paused due to failure",
    };
  }
  if (hasTargetRunning) {
    return {
      phase: "verifying",
      detail: "New replica healthy; draining previous container",
    };
  }
  return {
    phase: "starting",
    detail:
      updateStatus?.Message || "Starting new replica with zero-downtime order",
  };
}
