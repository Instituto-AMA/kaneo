import {
  ChevronRightIcon,
  CircleAlertIcon,
  Milestone as MilestoneIcon,
  PlusIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { groupTasksByMilestone } from "@/components/milestones/group-tasks-by-milestone";
import { MilestoneDeleteDialog } from "@/components/milestones/milestone-delete-dialog";
import { MilestoneDetailsSheet } from "@/components/milestones/milestone-details-sheet";
import { MilestoneFormDialog } from "@/components/milestones/milestone-form-dialog";
import { MilestoneRow } from "@/components/milestones/milestone-row";
import { MilestoneTaskList } from "@/components/milestones/milestone-task-list";
import { errorMessage } from "@/components/project/error-message";
import { toPositions } from "@/components/project/sortable/apply-order";
import { SortableList } from "@/components/project/sortable/sortable-list";
import { useSortableOrder } from "@/components/project/sortable/use-sortable-order";
import CreateTaskModal from "@/components/shared/modals/create-task-modal";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import useReorderMilestones from "@/hooks/mutations/milestone/use-reorder-milestones";
import useLiveMilestones from "@/hooks/queries/milestone/use-live-milestones";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type MilestoneListProps = {
  workspaceId: string;
  projectId: string;
  onOpenTask: (taskId: string) => void;
};

export function MilestoneList({ projectId, onOpenTask }: MilestoneListProps) {
  const { t } = useTranslation();
  const { canCreateTasks, canUpdateProjects } = useWorkspacePermission();
  const canManage = canUpdateProjects();
  const canCreateTask = canCreateTasks();
  const {
    data: milestones,
    isLoading,
    isError,
    refetch,
  } = useLiveMilestones(projectId);
  const { data: board } = useGetTasks(projectId);
  const { mutateAsync: reorderMilestones } = useReorderMilestones();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [creatingTaskMilestoneId, setCreatingTaskMilestoneId] = useState<
    string | null
  >(null);
  const [creating, setCreating] = useState(false);
  const [noMilestoneExpanded, setNoMilestoneExpanded] = useState(false);

  const sortedMilestones = useMemo(
    () =>
      [...(milestones ?? [])].sort(
        (left, right) => left.position - right.position,
      ),
    [milestones],
  );

  const { ordered, move } = useSortableOrder(sortedMilestones, async (next) => {
    if (!canManage) return;

    try {
      await reorderMilestones({
        projectId,
        milestones: toPositions(next),
      });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.saveError")));
    }
  });

  const grouped = useMemo(() => {
    const tasks: Task[] = [
      ...(board?.columns ?? []).flatMap((column) => column.tasks ?? []),
      ...(board?.plannedTasks ?? []),
      ...(board?.archivedTasks ?? []),
    ];

    return groupTasksByMilestone(tasks);
  }, [board]);

  const noMilestoneTasks = grouped.get(null) ?? [];
  const editing = editingId
    ? (ordered.find((item) => item.id === editingId) ?? null)
    : null;
  const deleting = deletingId
    ? (ordered.find((item) => item.id === deletingId) ?? null)
    : null;
  const details = detailsId
    ? (ordered.find((item) => item.id === detailsId) ?? null)
    : null;

  if (isLoading) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-2 overflow-auto p-4">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Empty className="h-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle role="heading" aria-level={2}>
            {t("tasks:milestones.loadError")}
          </EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            {t("common:error.tryAgain")}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (ordered.length === 0) {
    return (
      <Empty className="h-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MilestoneIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle role="heading" aria-level={2}>
            {t("tasks:milestones.empty")}
          </EmptyTitle>
          <EmptyDescription>
            {t("tasks:milestones.emptyDescription")}
          </EmptyDescription>
        </EmptyHeader>
        {canManage ? (
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreating(true)}
            >
              <PlusIcon aria-hidden="true" />
              {t("tasks:milestones.new")}
            </Button>
          </EmptyContent>
        ) : null}
        <MilestoneFormDialog
          projectId={projectId}
          open={creating}
          onOpenChange={setCreating}
        />
      </Empty>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto">
      <div className="flex flex-col divide-y divide-border/50">
        <SortableList
          ids={ordered.map((milestone) => milestone.id)}
          onMove={(from, to) => void move(from, to)}
        >
          {ordered.map((milestone) => (
            <MilestoneRow
              key={milestone.id}
              milestone={milestone}
              tasks={grouped.get(milestone.id) ?? []}
              projectId={projectId}
              canManage={canManage}
              canCreateTask={canCreateTask}
              onOpenTask={onOpenTask}
              onOpenDetails={() => setDetailsId(milestone.id)}
              onAddTask={() => setCreatingTaskMilestoneId(milestone.id)}
              onEdit={() => setEditingId(milestone.id)}
              onDelete={() => setDeletingId(milestone.id)}
            />
          ))}
        </SortableList>
      </div>

      {noMilestoneTasks.length > 0 ? (
        <div className="border-t border-border/50">
          <button
            type="button"
            aria-expanded={noMilestoneExpanded}
            onClick={() => setNoMilestoneExpanded((current) => !current)}
            className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/40"
          >
            <ChevronRightIcon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out",
                noMilestoneExpanded && "rotate-90",
              )}
            />
            <span className="min-w-0 flex-1 truncate text-left">
              {t("tasks:milestones.noMilestoneSection")}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {t("tasks:milestones.taskCount", {
                count: noMilestoneTasks.length,
              })}
            </span>
          </button>
          {noMilestoneExpanded ? (
            <MilestoneTaskList
              tasks={noMilestoneTasks}
              projectId={projectId}
              onOpenTask={onOpenTask}
            />
          ) : null}
        </div>
      ) : null}

      <MilestoneDetailsSheet
        projectId={projectId}
        milestone={details}
        milestones={ordered}
        tasks={details ? (grouped.get(details.id) ?? []) : []}
        canManage={canManage}
        onClose={() => setDetailsId(null)}
        onSelectMilestone={setDetailsId}
        onOpenTask={(taskId) => {
          setDetailsId(null);
          onOpenTask(taskId);
        }}
      />
      <MilestoneFormDialog
        projectId={projectId}
        milestone={editing}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditingId(null);
        }}
      />
      <MilestoneDeleteDialog
        projectId={projectId}
        milestone={deleting}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingId(null);
        }}
      />
      {canCreateTask ? (
        <CreateTaskModal
          open={creatingTaskMilestoneId !== null}
          onClose={() => setCreatingTaskMilestoneId(null)}
          projectId={projectId}
          defaultMilestoneId={creatingTaskMilestoneId ?? undefined}
        />
      ) : null}
    </div>
  );
}
