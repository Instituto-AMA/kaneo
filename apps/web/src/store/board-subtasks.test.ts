import { beforeEach, describe, expect, it } from "vite-plus/test";
import { useBoardSubtasksStore } from "./board-subtasks";

const store = useBoardSubtasksStore;

beforeEach(() => {
  store.setState(store.getInitialState());
});

describe("board subtasks", () => {
  it("keeps a single card unfolded: opening another closes the first", () => {
    store.getState().toggleExpanded("a");
    store.getState().toggleExpanded("b");
    expect(store.getState().expandedTaskId).toBe("b");

    store.getState().toggleExpanded("b");
    expect(store.getState().expandedTaskId).toBeNull();
  });

  it("folds every card when the nested view is switched on or off", () => {
    store.getState().setNested(true);
    store.getState().toggleExpanded("a");

    store.getState().setNested(false);
    expect(store.getState().expandedTaskId).toBeNull();

    store.getState().toggleExpanded("a");
    store.getState().setNested(true);
    expect(store.getState().expandedTaskId).toBeNull();
  });
});
