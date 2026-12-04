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
import { writeDismissedUpdateVersion } from "@/components/admin/system/update-dismissal";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { useAdminSystemUpdates } from "@/hooks/queries/admin/use-admin-system-updates";
import { VersionDisplay } from "./version-display";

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

const sampleUpdates: AdminSystemUpdates = {
  currentVersion: "0.1.0",
  repository: "Instituto-AMA/kaneo",
  checkedAt: "2026-12-04T15:00:00.000Z",
  releaseErrorCode: null,
  latestRelease: {
    version: "0.2.0",
    tagName: "v0.2.0",
    name: "Kaneo v0.2.0",
    notes: "### Features\n- Autonomous updates",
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
  vi.stubGlobal("__APP_VERSION__", "0.1.0");
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("VersionDisplay", () => {
  it("links to Instituto-AMA/kaneo releases and hides the update pill for non-admins", () => {
    vi.mocked(useAdminAccess).mockReturnValue({
      can: () => false,
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useAdminSystemUpdates).mockReturnValue({
      data: sampleUpdates,
    } as unknown as ReturnType<typeof useAdminSystemUpdates>);
    writeDismissedUpdateVersion("0.2.0");

    renderWithQuery(<VersionDisplay />);

    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe(
      "https://github.com/Instituto-AMA/kaneo/releases",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the dismissed update pill for admins and opens the update dialog on click", () => {
    vi.mocked(useAdminAccess).mockReturnValue({
      can: (permission: string) => permission === "instance:settings",
    } as unknown as ReturnType<typeof useAdminAccess>);
    vi.mocked(useAdminSystemUpdates).mockReturnValue({
      data: sampleUpdates,
    } as unknown as ReturnType<typeof useAdminSystemUpdates>);
    writeDismissedUpdateVersion("0.2.0");

    renderWithQuery(<VersionDisplay />);

    const pill = screen.getByRole("button", {
      name: "settings:adminSystem.instance.updates.openDialog:0.2.0",
    });
    expect(pill).toBeDefined();

    fireEvent.click(pill);
    expect(screen.getByText("Kaneo v0.2.0")).toBeDefined();
  });
});
