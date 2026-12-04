import { safeErrorCode } from "../safe-error-code";
import { normalizeSemver } from "./semver";

export type LatestReleaseInfo = {
  version: string;
  tagName: string;
  name: string;
  notes: string;
  publishedAt: string | null;
  htmlUrl: string;
};

export type ReleaseLookupResult = {
  repository: string;
  release: LatestReleaseInfo | null;
  checkedAt: string;
  errorCode: string | null;
};

const DEFAULT_REPO = "Instituto-AMA/kaneo";
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const CACHE_TTL_MS = 10 * 60 * 1000;

let cache:
  | {
      repository: string;
      expiresAt: number;
      result: ReleaseLookupResult;
    }
  | undefined;

export function resolveGithubRepository(): string {
  const configured = process.env.KANEO_GITHUB_REPO?.trim();
  if (configured && REPO_PATTERN.test(configured)) {
    return configured;
  }
  return DEFAULT_REPO;
}

export function clearReleaseCacheForTests(): void {
  cache = undefined;
}

export async function fetchLatestGithubRelease(options?: {
  forceRefresh?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<ReleaseLookupResult> {
  const repository = resolveGithubRepository();
  const now = Date.now();

  if (
    !options?.forceRefresh &&
    cache &&
    cache.repository === repository &&
    cache.expiresAt > now
  ) {
    return cache.result;
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const checkedAt = new Date(now).toISOString();

  try {
    const headers: Record<string, string> = {
      accept: "application/vnd.github+json",
      "user-agent": "kaneo-self-updater-check",
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) {
      headers.authorization = `Bearer ${token}`;
    }

    const response = await fetchFn(
      `https://api.github.com/repos/${repository}/releases/latest`,
      {
        headers,
        signal: AbortSignal.timeout(5_000),
      },
    );

    if (response.status === 404) {
      const result: ReleaseLookupResult = {
        repository,
        release: null,
        checkedAt,
        errorCode: null,
      };
      cache = { repository, expiresAt: now + CACHE_TTL_MS, result };
      return result;
    }

    if (!response.ok) {
      const errorCode = `HTTP_${response.status}`;
      if (cache && cache.repository === repository && cache.result.release) {
        return { ...cache.result, checkedAt, errorCode };
      }
      return { repository, release: null, checkedAt, errorCode };
    }

    const payload = (await response.json()) as {
      tag_name?: unknown;
      name?: unknown;
      body?: unknown;
      published_at?: unknown;
      html_url?: unknown;
      draft?: unknown;
      prerelease?: unknown;
    };

    if (payload.draft || payload.prerelease) {
      const result: ReleaseLookupResult = {
        repository,
        release: null,
        checkedAt,
        errorCode: null,
      };
      cache = { repository, expiresAt: now + CACHE_TTL_MS, result };
      return result;
    }

    const tagName =
      typeof payload.tag_name === "string" ? payload.tag_name : "";
    const version = normalizeSemver(tagName);
    if (!version) {
      return {
        repository,
        release: null,
        checkedAt,
        errorCode: "INVALID_TAG",
      };
    }

    const release: LatestReleaseInfo = {
      version,
      tagName,
      name:
        typeof payload.name === "string" && payload.name.trim()
          ? payload.name.trim()
          : tagName,
      notes: typeof payload.body === "string" ? payload.body : "",
      publishedAt:
        typeof payload.published_at === "string" ? payload.published_at : null,
      htmlUrl:
        typeof payload.html_url === "string"
          ? payload.html_url
          : `https://github.com/${repository}/releases/tag/${tagName}`,
    };

    const result: ReleaseLookupResult = {
      repository,
      release,
      checkedAt,
      errorCode: null,
    };
    cache = { repository, expiresAt: now + CACHE_TTL_MS, result };
    return result;
  } catch (error) {
    const errorCode = safeErrorCode(error);
    if (cache && cache.repository === repository && cache.result.release) {
      return { ...cache.result, checkedAt, errorCode };
    }
    return { repository, release: null, checkedAt, errorCode };
  }
}
