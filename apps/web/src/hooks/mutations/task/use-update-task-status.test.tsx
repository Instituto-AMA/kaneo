import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vite-plus/test";
import updateTaskStatus from "@/fetchers/task/update-task-status";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { useUpdateTaskStatus } from "./use-update-task-status";

vi.mock("@/fetchers/task/update-task-status", () => ({
  default: vi.fn(),
}));

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "Ship milestone",
    number: 1,
    description: null,
    status: "to-do",
    priority: "medium",
    milestoneId: "milestone-1",
    startDate: "2026-12-01T00:00:00.000Z",
    dueDate: "2026-12-05T00:00:00.000Z",
    position: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    userId: null,
    assigneeId: null,
    assigneeName: null,
    projectId: "project-1",
    ...overrides,
  };
}

function makeBoard(task: Task): ProjectWithTasks {
  return {
    id: "project-1",
    workspaceId: "workspace-1",
    name: "Project",
    slug: "PRJ",
    icon: null,
    description: null,
    isPublic: false,
    columns: [
      {
        id: "to-do",
        slug: "to-do",
        name: "To Do",
        icon: null,
        isFinal: false,
        tasks: [task],
      },
      {
        id: "done",
        slug: "done",
        name: "Done",
        icon: null,
        isFinal: true,
        tasks: [],
      },
    ],
    plannedTasks: [],
    archivedTasks: [],
  };
}

describe("useUpdateTaskStatus", () => {
  it("moves the task in the cached board immediately and invalidates milestones and roadmap", async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, refetchOnMount: false },
        mutations: { retry: false },
      },
    });
    const initialTask = makeTask();
    queryClient.setQueryData(["tasks", "project-1"], makeBoard(initialTask));
    queryClient.setQueryData(["milestones", "project-1"], []);
    queryClient.setQueryData(["roadmap", "workspace-1"], []);

    vi.mocked(updateTaskStatus).mockResolvedValue({
      ...initialTask,
      status: "done",
      position: 3,
    } as Awaited<ReturnType<typeof updateTaskStatus>>);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useUpdateTaskStatus(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ ...initialTask, status: "done" });
    });

    const board = queryClient.getQueryData<ProjectWithTasks>([
      "tasks",
      "project-1",
    ]);
    expect(board?.columns[0]?.tasks).toEqual([]);
    expect(board?.columns[1]?.tasks).toMatchObject([
      { id: "task-1", status: "done", position: 3 },
    ]);
    expect(
      queryClient.getQueryState(["milestones", "project-1"])?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(["roadmap", "workspace-1"])?.isInvalidated,
    ).toBe(true);
    queryClient.clear();
  });
});
