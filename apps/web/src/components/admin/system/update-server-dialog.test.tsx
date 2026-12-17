import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import {
  type AdminSystemUpdates,
  getAdminSystemUpdates,
} from "@/fetchers/admin/get-admin-system-updates";
import { getHealth } from "@/fetchers/get-health";
import { useApplyAdminSystemUpdate } from "@/hooks/mutations/admin/use-apply-admin-system-update";
import { UpdateServerDialog } from "./update-server-dialog";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts?.version) return `${key}:${String(opts.version)}`;
      if (opts?.seconds !== undefined) return `${key}:${String(opts.seconds)}`;
      return key;
    },
    i18n: { language: "en-US" },
  }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));

vi.mock("@/fetchers/admin/get-admin-system-updates", () => ({
  getAdminSystemUpdates: vi.fn(),
}));

vi.mock("@/fetchers/get-health", () => ({
  getHealth: vi.fn(),
}));

vi.mock("@/hooks/mutations/admin/use-apply-admin-system-update", () => ({
  useApplyAdminSystemUpdate: vi.fn(),
}));

function makeUpdates(
  overrides: Partial<AdminSystemUpdates> = {},
): AdminSystemUpdates {
  return {
    currentVersion: "0.1.0",
    repository: "Instituto-AMA/kaneo",
    checkedAt: "2026-12-04T15:00:00.000Z",
    releaseErrorCode: null,
    latestRelease: {
      version: "0.2.0",
      tagName: "v0.2.0",
      name: "Kaneo v0.2.0",
      notes: "### Highlights\n- Zero-downtime `start-first` updates",
      publishedAt: "2026-12-04T15:00:00.000Z",
      htmlUrl: "https://github.com/Instituto-AMA/kaneo/releases/tag/v0.2.0",
    },
    updateAvailable: true,
    selfUpdate: {
      configured: true,
      reachable: true,
      mode: "swarm",
      status: "idle",
      targetVersion: null,
      startedAt: null,
      completedAt: null,
      phaseDetail: null,
      error: null,
      errorCode: null,
    },
    ...overrides,
  };
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getAdminSystemUpdates).mockRejectedValue(
    new Error("transient network error"),
  );
  vi.mocked(useApplyAdminSystemUpdate).mockReturnValue({
    isPending: false,
    mutate: vi.fn(),
  } as unknown as ReturnType<typeof useApplyAdminSystemUpdate>);
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("UpdateServerDialog", () => {
  it("shows release notes and manual fallback command when self-updater is not configured", () => {
    const updates = makeUpdates({
      selfUpdate: {
        configured: false,
        reachable: false,
        mode: null,
        status: "idle",
        targetVersion: null,
        startedAt: null,
        completedAt: null,
        phaseDetail: null,
        error: null,
        errorCode: null,
      },
    });

    renderWithQuery(
      <UpdateServerDialog
        open
        onOpenChange={vi.fn()}
        updates={updates}
        canApply
      />,
    );

    expect(
      screen.getByText(
        "settings:adminSystem.instance.updates.manualFallbackTitle",
      ),
    ).toBeDefined();
    expect(
      screen.getByText(/KANEO_IMAGE_TAG=0\.2\.0 docker compose pull/),
    ).toBeDefined();
    expect(
      screen.queryByRole("button", {
        name: /settings:adminSystem.instance.updates.applyAction/,
      }),
    ).toBeNull();
  });

  it("transitions from live stepper to completed reload state once /api/health serves targetVersion", async () => {
    vi.useFakeTimers();
    vi.mocked(getHealth).mockResolvedValue({ status: "ok", version: "0.2.0" });

    const activeUpdates = makeUpdates({
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "verifying",
        targetVersion: "0.2.0",
        startedAt: new Date().toISOString(),
        completedAt: null,
        phaseDetail: "Waiting for healthcheck",
        error: null,
        errorCode: null,
      },
    });

    renderWithQuery(
      <UpdateServerDialog
        open
        onOpenChange={vi.fn()}
        updates={activeUpdates}
        canApply
      />,
    );

    expect(
      screen.getByText(
        "settings:adminSystem.instance.updates.status.verifying:0.2.0",
      ),
    ).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });

    expect(
      screen.getByText(
        "settings:adminSystem.instance.updates.status.completed:0.2.0",
      ),
    ).toBeDefined();
    expect(
      screen.getByRole("button", {
        name: "settings:adminSystem.instance.updates.reloadNow",
      }),
    ).toBeDefined();

    // Cancel auto-reload cleanly stops the countdown.
    fireEvent.click(
      screen.getByRole("button", {
        name: "settings:adminSystem.instance.updates.cancelAutoReload",
      }),
    );
    expect(
      screen.queryByText(/settings:adminSystem.instance.updates.reloadingIn/),
    ).toBeNull();
  });

  it("does not stick on stepper or reload loop after browser already runs completed version", () => {
    const postReloadUpdates = makeUpdates({
      currentVersion: "0.2.0",
      latestRelease: {
        version: "0.3.0",
        tagName: "v0.3.0",
        name: "Kaneo v0.3.0",
        notes: "### Next release\n- Fresh improvements",
        publishedAt: "2026-12-05T15:00:00.000Z",
        htmlUrl: "https://github.com/Instituto-AMA/kaneo/releases/tag/v0.3.0",
      },
      updateAvailable: true,
      selfUpdate: {
        configured: true,
        reachable: true,
        mode: "swarm",
        status: "completed",
        targetVersion: "0.2.0",
        startedAt: "2026-12-04T15:00:00.000Z",
        completedAt: "2026-12-04T15:01:00.000Z",
        phaseDetail: "Updated to v0.2.0",
        error: null,
        errorCode: null,
      },
    });

    renderWithQuery(
      <UpdateServerDialog
        open
        onOpenChange={vi.fn()}
        updates={postReloadUpdates}
        canApply
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "settings:adminSystem.instance.updates.applyAction:0.3.0",
      }),
    ).toBeDefined();
    expect(
      screen.queryByText(/settings:adminSystem.instance.updates.reloadingIn/),
    ).toBeNull();
  });

  it("soft-reloads only inside the modal across transient idle/network errors and reloads the page once fully finished", async () => {
    vi.useFakeTimers();
    const reloadSpy = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload: reloadSpy },
    });

    try {
      const pullingUpdates = makeUpdates({
        selfUpdate: {
          configured: true,
          reachable: true,
          mode: "swarm",
          status: "pulling",
          targetVersion: "0.2.0",
          startedAt: new Date().toISOString(),
          completedAt: null,
          phaseDetail: "Pulling layers",
          error: null,
          errorCode: null,
        },
      });
      const transientIdleUpdates = makeUpdates({
        selfUpdate: {
          configured: true,
          reachable: false,
          mode: null,
          status: "idle",
          targetVersion: null,
          startedAt: null,
          completedAt: null,
          phaseDetail: null,
          error: null,
          errorCode: "TIMEOUT",
        },
      });
      const startingUpdates = makeUpdates({
        selfUpdate: {
          configured: true,
          reachable: true,
          mode: "swarm",
          status: "starting",
          targetVersion: "0.2.0",
          startedAt: pullingUpdates.selfUpdate.startedAt,
          completedAt: null,
          phaseDetail: "Starting container",
          error: null,
          errorCode: null,
        },
      });
      const completedUpdates = makeUpdates({
        currentVersion: "0.2.0",
        updateAvailable: false,
        selfUpdate: {
          configured: true,
          reachable: true,
          mode: "swarm",
          status: "completed",
          targetVersion: "0.2.0",
          startedAt: pullingUpdates.selfUpdate.startedAt,
          completedAt: new Date().toISOString(),
          phaseDetail: "Traffic switched",
          error: null,
          errorCode: null,
        },
      });

      vi.mocked(getAdminSystemUpdates)
        .mockResolvedValueOnce(transientIdleUpdates)
        .mockRejectedValueOnce(new Error("502 Bad Gateway"))
        .mockResolvedValueOnce(startingUpdates)
        .mockResolvedValueOnce(completedUpdates);
      vi.mocked(getHealth)
        .mockResolvedValueOnce({ status: "ok", version: "0.1.0" })
        .mockRejectedValueOnce(new Error("ECONNRESET"))
        .mockResolvedValueOnce({ status: "ok", version: "0.1.0" })
        .mockResolvedValue({ status: "ok", version: "0.2.0" });

      const client = new QueryClient();
      const view = render(
        <QueryClientProvider client={client}>
          <UpdateServerDialog
            open
            onOpenChange={vi.fn()}
            updates={pullingUpdates}
            canApply
          />
        </QueryClientProvider>,
      );

      // Tick 0: transient unreachable idle response must NOT flash back to release notes.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(
        screen.getByText(
          "settings:adminSystem.instance.updates.status.pulling:0.2.0",
        ),
      ).toBeDefined();
      expect(
        screen.queryByRole("button", {
          name: /settings:adminSystem.instance.updates.applyAction/,
        }),
      ).toBeNull();

      // Even if the parent prop momentarily flips to idle, the modal stays locked on the stepper.
      view.rerender(
        <QueryClientProvider client={client}>
          <UpdateServerDialog
            open
            onOpenChange={vi.fn()}
            updates={transientIdleUpdates}
            canApply
          />
        </QueryClientProvider>,
      );
      expect(
        screen.getByText(
          "settings:adminSystem.instance.updates.status.pulling:0.2.0",
        ),
      ).toBeDefined();

      // Tick 1 (502 / ECONNRESET): still smoothly in pulling, no reload yet.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500);
      });
      expect(
        screen.getByText(
          "settings:adminSystem.instance.updates.status.pulling:0.2.0",
        ),
      ).toBeDefined();
      expect(reloadSpy).not.toHaveBeenCalled();

      // Tick 2: soft-reloads smoothly into starting.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500);
      });
      expect(
        screen.getByText(
          "settings:adminSystem.instance.updates.status.starting:0.2.0",
        ),
      ).toBeDefined();
      expect(reloadSpy).not.toHaveBeenCalled();

      // Tick 3: updater reports completed + /api/health returns 0.2.0 -> completed + countdown.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500);
      });
      expect(
        screen.getByText(
          "settings:adminSystem.instance.updates.status.completed:0.2.0",
        ),
      ).toBeDefined();
      expect(reloadSpy).not.toHaveBeenCalled();

      // Countdown completes -> triggers full page hot reload to load the new version.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3100);
      });
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
