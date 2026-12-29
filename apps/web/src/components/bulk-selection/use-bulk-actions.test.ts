import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { useBulkRequestStore } from "./bulk-request-store";
import { useBulkActions } from "./use-bulk-actions";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/hooks/queries/task/use-cached-project", () => ({
  useCachedProject: () => undefined,
}));
vi.mock("@/hooks/mutations/task/use-bulk-operations", () => ({
  useBulkOperations: () => ({ isDeleting: false }),
}));
vi.mock("@/hooks/mutations/task/use-create-task", () => ({
  default: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/queries/workspace/use-active-workspace", () => ({
  default: () => ({ data: undefined }),
}));
vi.mock("@/hooks/queries/workspace-users/use-get-project-members", () => ({
  default: () => ({ data: [] }),
}));
vi.mock("@/hooks/queries/label/use-get-labels-by-workspace", () => ({
  default: () => ({ data: [] }),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({
    canUpdateTasks: () => true,
    canCreateTasks: () => true,
    canDeleteTasks: () => true,
    canAssignTasks: () => true,
    canUpdateLabels: () => true,
  }),
}));

afterEach(() => {
  useBulkRequestStore.setState({ request: null, temporaryTaskId: null });
});

describe("useBulkActions", () => {
  // BulkBar closes the dialog from an effect keyed on this callback. A new
  // function per render made that effect loop and starved the task sheet.
  it("keeps the delete dialog close callback stable across renders", () => {
    const selected = new Set<string>();
    const clear = vi.fn();
    const { result, rerender } = renderHook(() =>
      useBulkActions(selected, clear),
    );
    const first = result.current.deleteConfirm.onOpenChange;

    rerender();

    expect(result.current.deleteConfirm.onOpenChange).toBe(first);
  });
});

describe("useBulkRequestStore.release", () => {
  it("does not notify subscribers when nothing is held", () => {
    const listener = vi.fn();
    const unsubscribe = useBulkRequestStore.subscribe(listener);

    useBulkRequestStore.getState().release();

    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("clears a held temporary task", () => {
    useBulkRequestStore.setState({ temporaryTaskId: "task-1" });

    useBulkRequestStore.getState().release();

    expect(useBulkRequestStore.getState().temporaryTaskId).toBeNull();
  });
});
