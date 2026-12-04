import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vite-plus/test";
import getMilestones from "@/fetchers/milestone/get-milestones";
import useGetMilestones from "./use-get-milestones";

vi.mock("@/fetchers/milestone/get-milestones", () => ({
  default: vi.fn(),
}));

it("refetches invalidated milestones on remount despite global refetchOnMount: false", async () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { refetchOnMount: false, retry: false },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  vi.mocked(getMilestones)
    .mockResolvedValueOnce([
      {
        id: "m1",
        projectId: "p1",
        name: "Alpha",
        description: null,
        startDate: null,
        targetDate: null,
        checkpoints: [],
        blockedBy: [],
        position: 0,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        progress: { total: 1, completed: 0, planned: 0, canceled: 0 },
      },
    ])
    .mockResolvedValueOnce([
      {
        id: "m1",
        projectId: "p1",
        name: "Alpha",
        description: null,
        startDate: null,
        targetDate: null,
        checkpoints: [],
        blockedBy: [],
        position: 0,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        progress: { total: 1, completed: 1, planned: 0, canceled: 0 },
      },
    ]);

  const first = renderHook(() => useGetMilestones("p1"), { wrapper });
  await waitFor(() =>
    expect(first.result.current.data?.[0]?.progress.completed).toBe(0),
  );
  first.unmount();

  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: ["milestones", "p1"] });
  });
  expect(getMilestones).toHaveBeenCalledTimes(1);

  const second = renderHook(() => useGetMilestones("p1"), { wrapper });
  await waitFor(() =>
    expect(second.result.current.data?.[0]?.progress.completed).toBe(1),
  );
  expect(getMilestones).toHaveBeenCalledTimes(2);

  second.unmount();
  queryClient.clear();
});
