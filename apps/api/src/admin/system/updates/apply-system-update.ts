import { HTTPException } from "hono/http-exception";
import { readAppVersion } from "../../../app-version";
import type { adminAuditRequest } from "../../audit/admin-audit-request";
import { recordAdminAction } from "../../audit/record-admin-action";
import { fetchLatestGithubRelease } from "./github-releases";
import type { SelfUpdateState } from "./schema";
import { compareSemver } from "./semver";
import { triggerSelfUpdate } from "./updater-client";

type AuditContext = ReturnType<typeof adminAuditRequest>;

export async function applySystemUpdate(options: {
  requestedVersion: string;
  audit: AuditContext;
}): Promise<SelfUpdateState> {
  const normalized = options.requestedVersion.replace(/^v/, "");
  const currentVersion = readAppVersion();

  if (currentVersion && compareSemver(normalized, currentVersion) === -1) {
    throw new HTTPException(409, {
      message: `Target v${normalized} is older than running v${currentVersion}`,
    });
  }

  let releaseResult = await fetchLatestGithubRelease({ forceRefresh: false });
  if (releaseResult.release?.version !== normalized) {
    releaseResult = await fetchLatestGithubRelease({ forceRefresh: true });
  }

  if (releaseResult.release?.version !== normalized) {
    throw new HTTPException(409, {
      message: `Target v${normalized} does not match an available GitHub release`,
    });
  }

  const state = await triggerSelfUpdate(normalized);
  await recordAdminAction({
    ...options.audit,
    action: "system.update_started",
    targetType: "instance",
    targetLabel: `v${normalized}`,
    metadata: {
      fromVersion: currentVersion,
      toVersion: normalized,
      mode: state.mode,
    },
  });

  return state;
}
