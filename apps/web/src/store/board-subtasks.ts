import { create } from "zustand";

type BoardSubtasksState = {
  /** Whether board cards unfold their subtasks beneath them. */
  nested: boolean;
  /** At most one card is unfolded at a time, and never across a reload. */
  expandedTaskId: string | null;
  setNested: (nested: boolean) => void;
  toggleExpanded: (taskId: string) => void;
  collapse: () => void;
};

export const useBoardSubtasksStore = create<BoardSubtasksState>((set) => ({
  nested: false,
  expandedTaskId: null,
  setNested: (nested) =>
    set((state) =>
      state.nested === nested ? state : { nested, expandedTaskId: null },
    ),
  toggleExpanded: (taskId) =>
    set((state) => ({
      expandedTaskId: state.expandedTaskId === taskId ? null : taskId,
    })),
  collapse: () =>
    set((state) =>
      state.expandedTaskId === null ? state : { expandedTaskId: null },
    ),
}));
