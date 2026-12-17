import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import { useApplyAdminSystemUpdate } from "@/hooks/mutations/admin/use-apply-admin-system-update";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { useAdminSystemUpdates } from "@/hooks/queries/admin/use-admin-system-updates";
import { UpdateAvailableCard } from "./update-available-card";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts?.version ? `${key}:${String(opts.version)}` : key,
    i18n: { language: "en-US" },
  }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));

vi.mock("@/hooks/queries/admin/use-admin-access", () => ({
  default: vi.fn(),
}));
vi.mock("@/hooks/queries/admin/use-admin-system-updates", () => ({
  ADMIN_SYSTEM_UPDATES_QUERY_KEY: ["admin", "system", "updates"],
  useAdminSystemUpdates: vi.fn(),
}));
vi.mock("@/hooks/mutations/admin/use-apply-admin-system-update", () => ({
  useApplyAdminSystemUpdate: vi.fn(),
}));

const sampleUpdates: AdminSystemUpdates = {
  currentVersion: "0.1.0",
  repository: "Instituto-AMA/kaneo",
  checkedAt: "2026-12-04T15:00:00.000Z",
  releaseErrorCode: null,
  latestRelease: {
    version: "0.2.0",
    tagName: "v0.2.0",
    name: "v0.2.0",
    notes: "### Features\n\n- Autonomous zero-downtime update",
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
};

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("UpdateAvailableCard", () => {
  it("renders nothing for non-admin users", () => {
    vi.mocked(useAdminAccess).mockReturnValue({
      can: () => false,
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useAdminSystemUpdates).mockReturnValue({
      data: sampleUpdates,
    } as unknown as ReturnType<typeof useAdminSystemUpdates>);
    vi.mocked(useApplyAdminSystemUpdate).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useApplyAdminSystemUpdate>);

    renderWithQuery(<UpdateAvailableCard />);
    expect(screen.queryByTestId("sidebar-update-card")).toBeNull();
  });

  it("shows update card for admins, opens review dialog, and triggers rollout", () => {
    const mutate = vi.fn();
    vi.mocked(useAdminAccess).mockReturnValue({
      can: () => true,
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useAdminSystemUpdates).mockReturnValue({
      data: sampleUpdates,
    } as unknown as ReturnType<typeof useAdminSystemUpdates>);
    vi.mocked(useApplyAdminSystemUpdate).mockReturnValue({
      mutate,
      isPending: false,
    } as unknown as ReturnType<typeof useApplyAdminSystemUpdate>);

    renderWithQuery(<UpdateAvailableCard />);
    expect(screen.getByTestId("sidebar-update-card")).toBeTruthy();
    expect(screen.getByText("v0.1.0")).toBeTruthy();
    expect(screen.getByText("v0.2.0")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "settings:adminSystem.instance.updates.updateShort",
      }),
    );

    const applyButton = screen.getByRole("button", {
      name: /settings:adminSystem\.instance\.updates\.applyAction:0\.2\.0/,
    });
    fireEvent.click(applyButton);
    expect(mutate).toHaveBeenCalledWith("0.2.0");
  });

  it("allows dismissing the notice for the current target version", () => {
    vi.mocked(useAdminAccess).mockReturnValue({
      can: () => true,
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useAdminSystemUpdates).mockReturnValue({
      data: sampleUpdates,
    } as unknown as ReturnType<typeof useAdminSystemUpdates>);
    vi.mocked(useApplyAdminSystemUpdate).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useApplyAdminSystemUpdate>);

    renderWithQuery(<UpdateAvailableCard />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "settings:adminSystem.instance.updates.dismiss",
      }),
    );
    expect(screen.queryByTestId("sidebar-update-card")).toBeNull();
  });

  it("keeps the update dialog mounted when updateAvailable flips false mid-rollout", () => {
    const mutate = vi.fn();
    vi.mocked(useAdminAccess).mockReturnValue({
      can: () => true,
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useApplyAdminSystemUpdate).mockReturnValue({
      mutate,
      isPending: false,
    } as unknown as ReturnType<typeof useApplyAdminSystemUpdate>);

    let currentUpdates: AdminSystemUpdates = {
      ...sampleUpdates,
      selfUpdate: {
        ...sampleUpdates.selfUpdate,
        status: "verifying",
        targetVersion: "0.2.0",
        startedAt: "2026-12-04T15:00:00.000Z",
      },
    };
    vi.mocked(useAdminSystemUpdates).mockImplementation(
      () =>
        ({
          data: currentUpdates,
        }) as unknown as ReturnType<typeof useAdminSystemUpdates>,
    );

    const client = new QueryClient();
    const view = render(
      <QueryClientProvider client={client}>
        <UpdateAvailableCard />
      </QueryClientProvider>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /settings:adminSystem\.instance\.updates\.sidebarUpdating:0\.2\.0/,
      }),
    );
    expect(
      screen.getByText(
        "settings:adminSystem.instance.updates.status.verifying:0.2.0",
      ),
    ).toBeTruthy();

    // New replica responds with updateAvailable: false before the browser reloads.
    currentUpdates = {
      ...sampleUpdates,
      currentVersion: "0.2.0",
      updateAvailable: false,
      selfUpdate: {
        ...sampleUpdates.selfUpdate,
        status: "completed",
        targetVersion: "0.2.0",
      },
    };
    view.rerender(
      <QueryClientProvider client={client}>
        <UpdateAvailableCard />
      </QueryClientProvider>,
    );

    // Sidebar notice hides cleanly, but the modal stays mounted without blinking out!
    expect(screen.queryByTestId("sidebar-update-card")).toBeNull();
    expect(
      screen.getByText(
        "settings:adminSystem.instance.updates.status.verifying:0.2.0",
      ),
    ).toBeTruthy();
  });
});
