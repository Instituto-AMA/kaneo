import { beforeEach, describe, expect, it } from "vite-plus/test";
import useBacklogBulkSelectionStore from "./backlog-bulk-selection";
import useBulkSelectionStore from "./bulk-selection";

const stores = [
  ["board and list", useBulkSelectionStore],
  ["backlog", useBacklogBulkSelectionStore],
] as const;

describe.each(stores)("%s range selection", (_name, store) => {
  beforeEach(() => {
    store.setState(store.getInitialState());
    store.getState().setAvailableTasks(["a", "b", "c", "d", "e"]);
  });

  it("selects an inclusive range in either direction and keeps other selections", () => {
    store.getState().toggleSelection("a");
    store.getState().toggleSelection("d");
    store.getState().selectRange("b");
    expect([...store.getState().selectedTaskIds]).toEqual(["a", "d", "b", "c"]);

    store.getState().selectRange("e");
    expect(store.getState().selectedTaskIds).toEqual(
      new Set(["a", "b", "c", "d", "e"]),
    );
    expect(store.getState().selectionAnchorId).toBe("d");
  });

  it("keeps a task without a row selected, but leaves it out of select-all", () => {
    store.getState().setAvailableTasks(["a", "b"], ["a", "b", "nested"]);
    store.getState().toggleSelection("nested");
    store.getState().setAvailableTasks(["a", "b"], ["a", "b", "nested"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set(["nested"]));

    store.getState().selectAll();
    expect(store.getState().selectedTaskIds).toEqual(new Set(["a", "b"]));

    store.getState().toggleSelection("nested");
    store.getState().setAvailableTasks(["a", "b"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set(["a", "b"]));
  });

  it("uses a plain clicked task as the anchor and falls back to the clicked task when the anchor disappears", () => {
    store.getState().setSelectionAnchor("b");
    store.getState().selectRange("d");
    expect(store.getState().selectedTaskIds).toEqual(new Set(["b", "c", "d"]));

    store.getState().clearSelection();
    store.getState().setSelectionAnchor("b");
    store.getState().setAvailableTasks(["d", "e"]);
    store.getState().selectRange("e");
    expect(store.getState().selectedTaskIds).toEqual(new Set(["e"]));
    expect(store.getState().selectionAnchorId).toBe("e");
  });

  it("follows the current visible order after filtering or reordering", () => {
    store.getState().toggleSelection("a");
    store.getState().setAvailableTasks(["e", "a", "d", "c"]);
    store.getState().selectRange("c");
    expect(store.getState().selectedTaskIds).toEqual(new Set(["a", "d", "c"]));
    expect(store.getState().selectionAnchorId).toBe("a");
  });

  it("clears the anchor with the selection", () => {
    store.getState().toggleSelection("b");
    store.getState().clearSelection();
    store.getState().selectRange("d");
    expect(store.getState().selectedTaskIds).toEqual(new Set(["d"]));
  });

  it("prunes removed or filtered-out tasks from selection when available tasks change", () => {
    store.getState().selectTasks(["a", "b", "c"]);
    store.getState().setAvailableTasks(["b", "d"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set(["b"]));
    expect(store.getState().isSelectMode).toBe(true);

    store.getState().setAvailableTasks(["d", "e"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set());
    expect(store.getState().isSelectMode).toBe(false);
    expect(store.getState().selectionAnchorId).toBeNull();
  });

  it("clears anchor when deselecting the last task and avoids empty select mode", () => {
    store.getState().toggleSelection("b");
    store.getState().deselectTask("b");
    expect(store.getState().selectionAnchorId).toBeNull();
    expect(store.getState().isSelectMode).toBe(false);

    store.getState().setAvailableTasks([]);
    store.getState().selectAll();
    expect(store.getState().isSelectMode).toBe(false);
    store.getState().selectTasks([]);
    expect(store.getState().isSelectMode).toBe(false);
  });

  it("clears and blocks selection when bulk permissions are unavailable", () => {
    store.getState().selectTasks(["a", "b"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set(["a", "b"]));

    store.getState().setCanSelect(false);
    expect(store.getState().canSelect).toBe(false);
    expect(store.getState().selectedTaskIds).toEqual(new Set());
    expect(store.getState().isSelectMode).toBe(false);
    expect(store.getState().selectionAnchorId).toBeNull();

    store.getState().selectTask("a");
    store.getState().toggleSelection("b");
    store.getState().selectAll();
    store.getState().selectRange("c");
    store.getState().selectTasks(["d"]);
    expect(store.getState().selectedTaskIds).toEqual(new Set());
    expect(store.getState().isSelectMode).toBe(false);

    store.getState().setCanSelect(true);
    store.getState().selectTask("a");
    expect(store.getState().selectedTaskIds).toEqual(new Set(["a"]));
  });
});
