import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MarkdownRenderer } from "@/components/public-project/markdown-renderer";
import CreateTaskModal from "@/components/shared/modals/create-task-modal";
import { milestoneState } from "@/components/timeline/milestone-state";
import { parseDate } from "@/components/timeline/parse-date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";
import type { MilestoneWithProgress } from "@/types/milestone";
import type Task from "@/types/task";
import { MilestoneDates } from "./milestone-dates";
import { MilestoneDeleteDialog } from "./milestone-delete-dialog";
import { MilestoneDetailsSection } from "./milestone-details-section";
import { MilestoneFormDialog } from "./milestone-form-dialog";
import { MilestoneProgressBar } from "./milestone-progress-bar";
import { MilestoneTaskList } from "./milestone-task-list";

type MilestoneDetailsSheetProps = {
  projectId: string;
  /** The milestone shown; null closes the panel. */
  milestone: MilestoneWithProgress | null;
  /** Every milestone of the project, to name its dependencies. */
  milestones: MilestoneWithProgress[];
  /** The milestone's tasks, in board order. */
  tasks: Task[];
  tasksLoading?: boolean;
  canManage: boolean;
  onClose: () => void;
  /** Shows another milestone, from one of its dependencies. */
  onSelectMilestone: (milestoneId: string) => void;
  onOpenTask: (taskId: string) => void;
};

const STATE_DOT = {
  open: "border-muted-foreground bg-background",
  completed: "border-emerald-500 bg-emerald-500",
  overdue: "border-red-500 bg-red-500/20",
} as const;

/**
 * A side panel with everything about one milestone: dates, progress,
 * description, checkpoints, what it waits for and what waits for it, and its
 * tasks. Editing and deleting open the same dialogs as the list.
 */
export function MilestoneDetailsSheet({
  projectId,
  milestone,
  milestones,
  tasks,
  tasksLoading = false,
  canManage,
  onClose,
  onSelectMilestone,
  onOpenTask,
}: MilestoneDetailsSheetProps) {
  const { t, i18n } = useTranslation();
  const { canCreateTasks } = useWorkspacePermission();
  const canCreate = canCreateTasks();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  // Keeps the content on screen while the panel slides out.
  const lastShown = useRef(milestone);
  const lastProjectId = useRef(projectId);
  if (milestone) {
    lastShown.current = milestone;
    if (projectId) lastProjectId.current = projectId;
  }
  const shown = milestone ?? lastShown.current;
  const effectiveProjectId = projectId || lastProjectId.current;

  const { blockedBy, blocks } = useMemo(() => {
    if (!shown) return { blockedBy: [], blocks: [] };
    const byId = new Map(milestones.map((m) => [m.id, m]));
    return {
      blockedBy: shown.blockedBy.flatMap((id) => byId.get(id) ?? []),
      blocks: milestones.filter((m) => m.blockedBy.includes(shown.id)),
    };
  }, [milestones, shown]);

  const checkpoints = useMemo(
    () =>
      [...(shown?.checkpoints ?? [])].sort(
        (a, b) =>
          (parseDate(a.date)?.getTime() ?? 0) -
          (parseDate(b.date)?.getTime() ?? 0),
      ),
    [shown],
  );

  if (!shown) return null;
  const state = milestoneState(shown);

  const dependencyRow = (label: string, list: MilestoneWithProgress[]) =>
    list.length > 0 ? (
      <div className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs">{label}</span>
        <div className="flex flex-wrap gap-1.5">
          {list.map((other) => (
            <button
              key={other.id}
              type="button"
              onClick={() => onSelectMilestone(other.id)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rotate-45 rounded-[1px] border",
                  STATE_DOT[milestoneState(other)],
                )}
              />
              <span className="truncate">{other.name}</span>
            </button>
          ))}
        </div>
      </div>
    ) : null;

  return (
    <>
      <Sheet
        open={milestone !== null}
        onOpenChange={(open) => !open && onClose()}
      >
        <SheetPopup side="right" className="max-w-md">
          <SheetHeader className="gap-3 pr-14">
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rotate-45 rounded-[1px] border",
                  STATE_DOT[state],
                )}
              />
              {t("tasks:milestones.label")}
              {state === "completed" ? (
                <Badge variant="success">
                  {t("tasks:milestones.details.completed")}
                </Badge>
              ) : null}
            </div>
            <SheetTitle className="text-balance text-lg leading-snug">
              {shown.name}
            </SheetTitle>
            <SheetDescription render={<div />}>
              <MilestoneDates
                startDate={shown.startDate}
                targetDate={shown.targetDate}
                isOverdue={state === "overdue"}
              />
            </SheetDescription>
            {canManage ? (
              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditing(true)}
                >
                  <PencilIcon aria-hidden="true" />
                  {t("tasks:milestones.details.edit")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-destructive-foreground hover:text-destructive-foreground"
                  onClick={() => setDeleting(true)}
                >
                  <Trash2Icon aria-hidden="true" />
                  {t("common:actions.delete")}
                </Button>
              </div>
            ) : null}
          </SheetHeader>

          <SheetPanel className="flex flex-col gap-6">
            <MilestoneDetailsSection
              title={t("tasks:milestones.details.progress")}
            >
              <MilestoneProgressBar progress={shown.progress} />
            </MilestoneDetailsSection>

            {shown.description ? (
              <MilestoneDetailsSection
                title={t("tasks:milestones.description")}
              >
                <MarkdownRenderer
                  content={shown.description}
                  className="[&_.kaneo-tiptap-content_.ProseMirror]:text-sm [&_.kaneo-tiptap-content_.ProseMirror]:leading-relaxed"
                />
              </MilestoneDetailsSection>
            ) : null}

            {checkpoints.length > 0 ? (
              <MilestoneDetailsSection
                title={t("tasks:milestones.checkpoints")}
              >
                <ol className="flex flex-col">
                  {checkpoints.map((checkpoint, index) => (
                    <li
                      key={checkpoint.id}
                      className="relative flex items-center gap-3 py-1.5 pl-5 text-sm"
                    >
                      {index < checkpoints.length - 1 ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 left-[4px] h-full w-px bg-border"
                        />
                      ) : null}
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-0 size-[9px] -translate-y-1/2 rounded-full border-2 border-foreground bg-background"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {checkpoint.name}
                      </span>
                      <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                        {formatDateMedium(checkpoint.date, i18n?.language)}
                      </span>
                    </li>
                  ))}
                </ol>
              </MilestoneDetailsSection>
            ) : null}

            {blockedBy.length > 0 || blocks.length > 0 ? (
              <MilestoneDetailsSection
                title={t("tasks:milestones.details.dependencies")}
              >
                <div className="flex flex-col gap-3">
                  {dependencyRow(t("tasks:milestones.blockedBy"), blockedBy)}
                  {dependencyRow(t("tasks:milestones.details.blocks"), blocks)}
                </div>
              </MilestoneDetailsSection>
            ) : null}

            <MilestoneDetailsSection
              title={t("tasks:milestones.details.tasks")}
              aside={
                <div className="flex items-center gap-2">
                  <span>
                    {t("tasks:milestones.taskCount", { count: tasks.length })}
                  </span>
                  {canCreate && effectiveProjectId ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => setCreatingTask(true)}
                    >
                      <PlusIcon aria-hidden="true" />
                      {t("tasks:milestones.addTask")}
                    </Button>
                  ) : null}
                </div>
              }
            >
              <div className="overflow-hidden rounded-lg border [&>div]:border-t-0">
                {tasksLoading ? (
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-4/5" />
                  </div>
                ) : (
                  <MilestoneTaskList
                    tasks={tasks}
                    projectId={effectiveProjectId}
                    onOpenTask={onOpenTask}
                  />
                )}
              </div>
            </MilestoneDetailsSection>
          </SheetPanel>
        </SheetPopup>
      </Sheet>

      <MilestoneFormDialog
        projectId={effectiveProjectId}
        milestone={editing ? shown : null}
        open={editing}
        onOpenChange={setEditing}
      />
      <MilestoneDeleteDialog
        projectId={effectiveProjectId}
        milestone={deleting ? shown : null}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={onClose}
      />
      {canCreate && effectiveProjectId ? (
        <CreateTaskModal
          open={creatingTask}
          onClose={() => setCreatingTask(false)}
          projectId={effectiveProjectId}
          defaultMilestoneId={shown.id}
        />
      ) : null}
    </>
  );
}
