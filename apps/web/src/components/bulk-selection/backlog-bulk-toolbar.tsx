import { useTaskActionShortcuts } from "@/components/project/task-view-keys/use-task-action-shortcuts";
import useBacklogBulkSelectionStore from "@/store/backlog-bulk-selection";
import { BulkBar } from "./bulk-bar";

function BacklogBulkToolbar() {
  const { selectedTaskIds, clearSelection, selectAll, setCanSelect } =
    useBacklogBulkSelectionStore();
  useTaskActionShortcuts(useBacklogBulkSelectionStore);
  return (
    <BulkBar
      variant="backlog"
      selectedTaskIds={selectedTaskIds}
      clearSelection={clearSelection}
      selectAll={selectAll}
      setCanSelect={setCanSelect}
      getFocusedTaskId={() =>
        useBacklogBulkSelectionStore.getState().focusedTaskId
      }
    />
  );
}

export default BacklogBulkToolbar;
