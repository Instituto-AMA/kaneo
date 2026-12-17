import { useTaskActionShortcuts } from "@/components/project/task-view-keys/use-task-action-shortcuts";
import useBulkSelectionStore from "@/store/bulk-selection";
import { BulkBar } from "./bulk-bar";

function BulkToolbar() {
  const { selectedTaskIds, clearSelection, selectAll, setCanSelect } =
    useBulkSelectionStore();
  useTaskActionShortcuts(useBulkSelectionStore);
  return (
    <BulkBar
      variant="board"
      selectedTaskIds={selectedTaskIds}
      clearSelection={clearSelection}
      selectAll={selectAll}
      setCanSelect={setCanSelect}
      getFocusedTaskId={() => useBulkSelectionStore.getState().focusedTaskId}
    />
  );
}

export default BulkToolbar;
