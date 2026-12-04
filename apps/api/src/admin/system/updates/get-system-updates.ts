import { readAppVersion } from "../../../app-version";
import { fetchLatestGithubRelease } from "./github-releases";
import { isNewerSemver } from "./semver";
import { getSelfUpdateStatus } from "./updater-client";

export async function getSystemUpdates(options: { forceRefresh: boolean }) {
  const currentVersion = readAppVersion();
  const [releaseResult, selfUpdate] = await Promise.all([
    fetchLatestGithubRelease({ forceRefresh: options.forceRefresh }),
    getSelfUpdateStatus(),
  ]);

  return {
    currentVersion,
    repository: releaseResult.repository,
    checkedAt: releaseResult.checkedAt,
    releaseErrorCode: releaseResult.errorCode,
    latestRelease: releaseResult.release,
    updateAvailable: isNewerSemver(
      releaseResult.release?.version,
      currentVersion,
    ),
    selfUpdate,
  };
}
