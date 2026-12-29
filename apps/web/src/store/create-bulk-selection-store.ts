import { create } from "zustand";

export interface BulkSelectionState {
  selectedTaskIds: Set<string>;
  isSelectMode: boolean;
  canSelect: boolean;
  availableTaskIds: string[];
  selectionAnchorId: string | null;
  focusedTaskId: string | null;
  focusedTaskRowId: string | null;

  setCanSelect: (canSelect: boolean) => void;
  selectTask: (taskId: string) => void;
  deselectTask: (taskId: string) => void;
  toggleSelection: (taskId: string) => void;
  setSelectionAnchor: (taskId: string) => void;
  selectRange: (taskId: string) => void;
  clearSelection: () => void;
  selectAll: () => void;
  selectTasks: (taskIds: string[]) => void;
  /**
   * `taskIds` are the rows a range or select-all walks. `selectableIds` may
   * add tasks that stay selected without a row of their own, such as subtasks
   * folded inside a board card.
   */
  setAvailableTasks: (taskIds: string[], selectableIds?: string[]) => void;
  getSelectedCount: () => number;
  isSelected: (taskId: string) => boolean;
  setFocusedTask: (taskId: string | null, rowId?: string | null) => void;
  clearFocus: () => void;
}

export function createBulkSelectionStore() {
  return create<BulkSelectionState>((set, get) => ({
    selectedTaskIds: new Set(),
    isSelectMode: false,
    canSelect: true,
    availableTaskIds: [],
    selectionAnchorId: null,
    focusedTaskId: null,
    focusedTaskRowId: null,

    setCanSelect: (canSelect: boolean) =>
      set((state) => {
        if (state.canSelect === canSelect) return state;
        return {
          canSelect,
          ...(canSelect
            ? {}
            : {
                selectedTaskIds: new Set(),
                isSelectMode: false,
                selectionAnchorId: null,
              }),
        };
      }),

    selectTask: (taskId: string) =>
      set((state) => {
        if (!state.canSelect) return state;
        return {
          selectedTaskIds: new Set([...state.selectedTaskIds, taskId]),
          isSelectMode: true,
          selectionAnchorId: taskId,
        };
      }),

    deselectTask: (taskId: string) =>
      set((state) => {
        const newSet = new Set(state.selectedTaskIds);
        newSet.delete(taskId);
        return {
          selectedTaskIds: newSet,
          isSelectMode: newSet.size > 0,
          selectionAnchorId: newSet.size > 0 ? taskId : null,
        };
      }),

    toggleSelection: (taskId: string) => {
      const { selectedTaskIds, canSelect } = get();
      if (!canSelect && !selectedTaskIds.has(taskId)) return;
      if (selectedTaskIds.has(taskId)) {
        get().deselectTask(taskId);
      } else {
        get().selectTask(taskId);
      }
    },

    setSelectionAnchor: (taskId: string) => set({ selectionAnchorId: taskId }),

    selectRange: (taskId: string) =>
      set((state) => {
        if (!state.canSelect) return state;
        const end = state.availableTaskIds.indexOf(taskId);
        const start = state.availableTaskIds.indexOf(
          state.selectionAnchorId ?? "",
        );
        const range =
          start < 0 || end < 0
            ? [taskId]
            : state.availableTaskIds.slice(
                Math.min(start, end),
                Math.max(start, end) + 1,
              );
        const nextSet = new Set([...state.selectedTaskIds, ...range]);
        return {
          selectedTaskIds: nextSet,
          isSelectMode: nextSet.size > 0,
          selectionAnchorId:
            start < 0 || end < 0 ? taskId : state.selectionAnchorId,
        };
      }),

    clearSelection: () =>
      set({
        selectedTaskIds: new Set(),
        isSelectMode: false,
        selectionAnchorId: null,
      }),

    selectAll: () =>
      set((state) => {
        if (!state.canSelect) return state;
        const nextSet = new Set(state.availableTaskIds);
        return {
          selectedTaskIds: nextSet,
          isSelectMode: nextSet.size > 0,
          selectionAnchorId: null,
        };
      }),

    selectTasks: (taskIds: string[]) =>
      set((state) => {
        if (!state.canSelect) return state;
        const nextSet = new Set([...state.selectedTaskIds, ...taskIds]);
        return {
          selectedTaskIds: nextSet,
          isSelectMode: nextSet.size > 0,
        };
      }),

    setAvailableTasks: (taskIds: string[], selectableIds = taskIds) =>
      set((state) => {
        const available = new Set(selectableIds);
        let changed = false;
        const pruned = new Set<string>();
        for (const id of state.selectedTaskIds) {
          if (available.has(id)) {
            pruned.add(id);
          } else {
            changed = true;
          }
        }
        const selectedTaskIds = changed ? pruned : state.selectedTaskIds;
        return {
          availableTaskIds: taskIds,
          selectedTaskIds,
          isSelectMode: selectedTaskIds.size > 0,
          selectionAnchorId: available.has(state.selectionAnchorId ?? "")
            ? state.selectionAnchorId
            : null,
        };
      }),

    getSelectedCount: () => {
      const { selectedTaskIds } = get();
      return selectedTaskIds.size;
    },

    isSelected: (taskId: string) => {
      const { selectedTaskIds } = get();
      return selectedTaskIds.has(taskId);
    },

    setFocusedTask: (taskId, rowId = null) =>
      set((state) => ({
        focusedTaskId: taskId,
        focusedTaskRowId: rowId,
        selectionAnchorId:
          taskId && state.selectedTaskIds.size === 0
            ? taskId
            : state.selectionAnchorId,
      })),

    clearFocus: () =>
      set(() => ({
        focusedTaskId: null,
        focusedTaskRowId: null,
      })),
  }));
}
