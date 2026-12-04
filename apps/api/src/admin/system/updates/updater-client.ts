import { HTTPException } from "hono/http-exception";
import { safeErrorCode } from "../safe-error-code";
import {
  SELF_UPDATE_PHASES,
  type SelfUpdatePhase,
  type SelfUpdateState,
} from "./schema";

type RawUpdaterResponse = {
  mode?: unknown;
  status?: unknown;
  targetVersion?: unknown;
  startedAt?: unknown;
  completedAt?: unknown;
  phaseDetail?: unknown;
  message?: unknown;
  error?: unknown;
};

const VALID_PHASES = new Set<SelfUpdatePhase>(SELF_UPDATE_PHASES);

function readUpdaterConfig(): { url: string; token: string } | null {
  const url = process.env.KANEO_UPDATER_URL?.trim().replace(/\/+$/, "");
  const token = process.env.KANEO_UPDATER_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

function createIdleSelfUpdateState(
  configured: boolean,
  errorCode: string | null = null,
): SelfUpdateState {
  return {
    configured,
    reachable: false,
    mode: null,
    status: "idle",
    targetVersion: null,
    startedAt: null,
    completedAt: null,
    phaseDetail: null,
    error: null,
    errorCode,
  };
}

function normalizeState(
  raw: RawUpdaterResponse,
  configured: boolean,
  reachable: boolean,
  errorCode: string | null = null,
): SelfUpdateState {
  const status = VALID_PHASES.has(raw.status as SelfUpdatePhase)
    ? (raw.status as SelfUpdatePhase)
    : "idle";
  const mode = raw.mode === "swarm" || raw.mode === "compose" ? raw.mode : null;
  const phaseDetail =
    typeof raw.phaseDetail === "string"
      ? raw.phaseDetail
      : typeof raw.message === "string"
        ? raw.message
        : null;

  return {
    configured,
    reachable,
    mode,
    status,
    targetVersion:
      typeof raw.targetVersion === "string" ? raw.targetVersion : null,
    startedAt: typeof raw.startedAt === "string" ? raw.startedAt : null,
    completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
    phaseDetail,
    error: typeof raw.error === "string" ? raw.error : null,
    errorCode,
  };
}

export async function getSelfUpdateStatus(
  fetchImpl: typeof fetch = fetch,
): Promise<SelfUpdateState> {
  const config = readUpdaterConfig();
  if (!config) {
    return createIdleSelfUpdateState(false);
  }

  try {
    const response = await fetchImpl(`${config.url}/status`, {
      headers: { Authorization: `Bearer ${config.token}` },
      signal: AbortSignal.timeout(3_000),
    });

    if (!response.ok) {
      return createIdleSelfUpdateState(true, `HTTP_${response.status}`);
    }

    const payload = (await response.json()) as RawUpdaterResponse;
    return normalizeState(payload, true, true);
  } catch (error) {
    return createIdleSelfUpdateState(true, safeErrorCode(error));
  }
}

export async function triggerSelfUpdate(
  version: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SelfUpdateState> {
  const config = readUpdaterConfig();
  if (!config) {
    throw new HTTPException(409, {
      message: "Self-updater service is not configured on this instance",
    });
  }

  let response: Response;
  try {
    response = await fetchImpl(`${config.url}/update`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ version }),
      signal: AbortSignal.timeout(5_000),
    });
  } catch (error) {
    throw new HTTPException(502, {
      message: `Unable to reach the updater service (${safeErrorCode(error)})`,
    });
  }

  const payload = (await response
    .json()
    .catch(() => ({}))) as RawUpdaterResponse;

  if (response.status === 409) {
    throw new HTTPException(409, {
      message:
        typeof payload.error === "string"
          ? payload.error
          : "A server update is already in progress",
    });
  }

  if (!response.ok) {
    throw new HTTPException(502, {
      message:
        typeof payload.error === "string"
          ? payload.error
          : `Updater rejected request (${response.status})`,
    });
  }

  return normalizeState(payload, true, true);
}
