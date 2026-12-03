import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AddColumnRow } from "@/components/project/columns/add-column-row";
import { ColumnListHeader } from "@/components/project/columns/column-list-header";
import { ColumnListSkeleton } from "@/components/project/columns/column-list-skeleton";
import { ColumnRow } from "@/components/project/columns/column-row";
import { DeleteColumnDialog } from "@/components/project/columns/delete-column-dialog";
import type { ProjectColumn } from "@/components/project/columns/types";
import { errorMessage } from "@/components/project/error-message";
import { toPositions } from "@/components/project/sortable/apply-order";
import { SortableList } from "@/components/project/sortable/sortable-list";
import { useSortableOrder } from "@/components/project/sortable/use-sortable-order";
import { SettingsCard } from "@/components/settings/settings-card";
import { useCreateColumn } from "@/hooks/mutations/column/use-create-column";
import { useDeleteColumn } from "@/hooks/mutations/column/use-delete-column";
import { useReorderColumns } from "@/hooks/mutations/column/use-reorder-columns";
import { useUpdateColumn } from "@/hooks/mutations/column/use-update-column";
import { useGetColumns } from "@/hooks/queries/column/use-get-columns";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { HttpError } from "@/lib/http-error";
import { toast } from "@/lib/toast";

type ColumnListProps = {
  projectId: string;
};

const NO_COLUMNS: ProjectColumn[] = [];

export function ColumnList({ projectId }: ColumnListProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: columns = NO_COLUMNS, isLoading } = useGetColumns(projectId);
  const { data: board, refetch: refetchTasks } = useGetTasks(projectId);
  const { mutateAsync: createColumn } = useCreateColumn();
  const { mutateAsync: updateColumn } = useUpdateColumn();
  const { mutateAsync: deleteColumn, isPending: deleting } = useDeleteColumn();
  const { mutateAsync: reorderColumns } = useReorderColumns();
  const permissions = useWorkspacePermission();
  const canEdit = permissions.canUpdateProjects();
  const canDeleteTasks = permissions.canDeleteTasks?.() ?? true;
  const canMoveTasks = permissions.canUpdateTasks?.() ?? true;
  const [pendingDelete, setPendingDelete] = useState<ProjectColumn | null>(
    null,
  );

  const tasksBySlug = useMemo(() => {
    const map = new Map<
      string,
      { id: string; title: string; number: number | null }[]
    >();
    for (const column of board?.columns ?? []) {
      map.set(
        column.slug,
        column.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          number: task.number ?? null,
        })),
      );
    }
    return map;
  }, [board?.columns]);

  const { ordered, move } = useSortableOrder(columns, async (next) => {
    try {
      await reorderColumns({ projectId, columns: toPositions(next) });
    } catch (error) {
      toast.error(errorMessage(error, t("settings:columnEditor.reorderError")));
    }
  });

  const update = async (
    id: string,
    data: { name?: string; icon?: string; isFinal?: boolean },
    fallbackKey: string,
  ) => {
    try {
      await updateColumn({ id, projectId, data });
      return true;
    } catch (error) {
      toast.error(errorMessage(error, t(fallbackKey)));
      return false;
    }
  };

  const create = async (data: { name: string; icon: string }) => {
    try {
      await createColumn({ projectId, data });
      return true;
    } catch (error) {
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastCreateError")),
      );
      return false;
    }
  };

  const confirmDelete = async (options: {
    deleteTasks?: boolean;
    moveToColumnId?: string;
  }) => {
    if (!pendingDelete) return;
    try {
      await deleteColumn({
        id: pendingDelete.id,
        projectId,
        ...options,
      });
      setPendingDelete(null);
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) {
        await refetchTasks();
        return;
      }
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastDeleteError")),
      );
    }
  };

  const reviewOnBoard = () => {
    if (!pendingDelete || !board?.workspaceId) return;
    try {
      window.localStorage.setItem(
        `kaneo:board-filters:${projectId}`,
        JSON.stringify({ status: [pendingDelete.slug] }),
      );
    } catch {
      // Ignore storage quota errors and still navigate to the board.
    }
    setPendingDelete(null);
    void navigate({
      to: "/dashboard/workspace/$workspaceId/project/$projectId/board",
      params: { workspaceId: board.workspaceId, projectId },
    });
  };

  if (isLoading) return <ColumnListSkeleton />;

  const pendingDeleteTasks = pendingDelete
    ? (tasksBySlug.get(pendingDelete.slug) ?? [])
    : [];
  const otherColumns = pendingDelete
    ? ordered.filter((column) => column.id !== pendingDelete.id)
    : [];

  return (
    <>
      <SettingsCard>
        <ColumnListHeader />
        <SortableList ids={ordered.map((column) => column.id)} onMove={move}>
          {ordered.map((column) => (
            <ColumnRow
              key={column.id}
              column={column}
              taskCount={tasksBySlug.get(column.slug)?.length}
              canEdit={canEdit}
              onRename={(name) =>
                update(
                  column.id,
                  { name },
                  "settings:columnEditor.toastRenameError",
                )
              }
              onChangeIcon={(icon) =>
                void update(
                  column.id,
                  { icon },
                  "settings:columnEditor.toastUpdateError",
                )
              }
              onToggleFinal={async (isFinal) => {
                await update(
                  column.id,
                  { isFinal },
                  "settings:columnEditor.toastUpdateError",
                );
              }}
              onDelete={() => setPendingDelete(column)}
            />
          ))}
        </SortableList>
        {canEdit ? <AddColumnRow onCreate={create} /> : null}
      </SettingsCard>
      <DeleteColumnDialog
        column={pendingDelete}
        otherColumns={otherColumns}
        tasksInColumn={pendingDeleteTasks}
        projectSlug={board?.slug}
        pending={deleting}
        canDeleteTasks={canDeleteTasks}
        canMoveTasks={canMoveTasks}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        onConfirm={(options) => void confirmDelete(options)}
        onReviewOnBoard={board?.workspaceId ? reviewOnBoard : undefined}
      />
    </>
  );
}
