import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteColumn, {
  type DeleteColumnInput,
} from "@/fetchers/column/delete-column";

export function useDeleteColumn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      deleteTasks,
      moveToColumnId,
    }: {
      id: string;
      projectId: string;
    } & DeleteColumnInput) => deleteColumn(id, { deleteTasks, moveToColumnId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ refetchType: "all" });
    },
  });
}
