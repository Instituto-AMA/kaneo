import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { scheduledTasks } from "@/components/timeline/scheduled-tasks";
import { TaskTimelineBar } from "@/components/timeline/task-timeline-bar";
import { TaskTimelineLabel } from "@/components/timeline/task-timeline-label";
import type {
  TimelineRange,
  TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import type { RoadmapProject } from "@/types/milestone";
import { ROADMAP_LABEL_WIDTH } from "./roadmap-label-width";

type RoadmapProjectTasksProps = {
  project: RoadmapProject;
  range: TimelineRange;
  zoom: TimelineZoom;
  width: number;
  onOpenTask: (projectId: string, taskId: string) => void;
};

/** An expanded project's dated tasks, one row each, under its roadmap row. */
export function RoadmapProjectTasks({
  project,
  range,
  zoom,
  width,
  onOpenTask,
}: RoadmapProjectTasksProps) {
  const { t } = useTranslation();
  // Loaded only while the project is expanded.
  const { data: board, isPending, isError } = useGetTasks(project.id);
  const items = useMemo(() => (board ? scheduledTasks(board) : []), [board]);
  const open = (taskId: string) => onOpenTask(project.id, taskId);
  const { canUpdateTasks } = useWorkspacePermission();
  const canEdit = canUpdateTasks();

  if (isError || items.length === 0) {
    const message = isError
      ? t("workspace:roadmap.tasksLoadError")
      : isPending
        ? t("workspace:roadmap.loadingTasks")
        : t("tasks:milestones.noScheduledTasks");
    return (
      <div className="flex">
        <p
          className="sticky left-0 z-20 flex h-8 shrink-0 items-center border-border border-r border-b bg-background pl-9 text-muted-foreground text-xs"
          style={{ width: ROADMAP_LABEL_WIDTH }}
        >
          {message}
        </p>
        <div
          className="relative h-8 border-border/40 border-b bg-muted/20"
          style={{ width }}
        />
      </div>
    );
  }

  return (
    <>
      {items.map((item, index) => (
        <div
          key={item.task.id}
          className="group/line flex motion-safe:animate-timeline-row-in"
        >
          <div
            className="sticky left-0 z-20 shrink-0 border-border border-r border-b bg-background"
            style={{ width: ROADMAP_LABEL_WIDTH }}
          >
            <div className="h-full transition-colors duration-150 group-hover/line:bg-accent/40">
              <TaskTimelineLabel
                item={item}
                projectSlug={project.slug}
                onOpen={open}
                last={index === items.length - 1}
              />
            </div>
          </div>
          <div
            className={cn(
              "relative isolate h-8 border-border/40 border-b bg-muted/25 transition-colors duration-150 group-hover/line:bg-accent/30",
            )}
            style={{ width }}
          >
            <TaskTimelineBar
              canEdit={canEdit}
              item={item}
              projectSlug={project.slug}
              range={range}
              zoom={zoom}
              onOpen={open}
            />
          </div>
        </div>
      ))}
    </>
  );
}
