import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
  clearReleaseCacheForTests,
  fetchLatestGithubRelease,
} from "./github-releases";

describe("fetchLatestGithubRelease", () => {
  afterEach(() => {
    clearReleaseCacheForTests();
    vi.unstubAllEnvs();
  });

  it("parses a GitHub release response and caches it until refreshed", async () => {
    vi.stubEnv("KANEO_GITHUB_REPO", "Instituto-AMA/kaneo");
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          tag_name: "v0.2.0",
          name: "v0.2.0",
          body: "### Features\n\n- Self-update button",
          published_at: "2026-12-04T12:00:00Z",
          html_url:
            "https://github.com/Instituto-AMA/kaneo/releases/tag/v0.2.0",
          draft: false,
          prerelease: false,
        }),
        { status: 200 },
      ),
    );

    const first = await fetchLatestGithubRelease({ fetchImpl: mockFetch });
    expect(first.release?.version).toBe("0.2.0");
    expect(first.release?.tagName).toBe("v0.2.0");
    expect(first.errorCode).toBeNull();
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const second = await fetchLatestGithubRelease({ fetchImpl: mockFetch });
    expect(second.release?.version).toBe("0.2.0");
    expect(mockFetch).toHaveBeenCalledTimes(1);

    await fetchLatestGithubRelease({
      forceRefresh: true,
      fetchImpl: mockFetch,
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("handles 404 (no releases yet) gracefully without error", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(new Response("Not Found", { status: 404 }));
    const res = await fetchLatestGithubRelease({ fetchImpl: mockFetch });
    expect(res.release).toBeNull();
    expect(res.errorCode).toBeNull();
  });
});
