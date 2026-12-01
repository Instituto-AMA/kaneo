import { ChartGantt } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { parseDate } from "@/components/timeline/parse-date";
import { TimelineGrid } from "@/components/timeline/timeline-grid";
import { TimelineHeader } from "@/components/timeline/timeline-header";
import {
  buildTimelineRange,
  type TimelineRange,
  type TimelineZoom,
  timelineWidth,
} from "@/components/timeline/timeline-scale";
import { TimelineTodayLine } from "@/components/timeline/timeline-today-line";
import { TimelineZoomSelect } from "@/components/timeline/timeline-zoom-select";
import { useDragToPan } from "@/components/timeline/use-drag-to-pan";
import { useGrowingRange } from "@/components/timeline/use-growing-range";
import { useScrollToToday } from "@/components/timeline/use-scroll-to-today";
import { useTimelineUndo } from "@/components/timeline/use-timeline-undo";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import useGetRoadmap from "@/hooks/queries/milestone/use-get-roadmap";
import { ROADMAP_LABEL_WIDTH } from "./roadmap-label-width";
import { RoadmapMilestoneSheet } from "./roadmap-milestone-sheet";
import { RoadmapProjectGroup } from "./roadmap-project-group";
import { RoadmapProjectSheet } from "./roadmap-project-sheet";

type RoadmapViewProps = {
  workspaceId: string;
  onOpenTask: (projectId: string, taskId: string) => void;
};

export function RoadmapView({ workspaceId, onOpenTask }: RoadmapViewProps) {
  const { t } = useTranslation();
  const { data: projects, isLoading, isError } = useGetRoadmap(workspaceId);
  const [zoom, setZoom] = useState<TimelineZoom>("quarter");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  // The open details panel: a project, or one of its milestones.
  const [details, setDetails] = useState<{
    projectId: string;
    milestoneId: string | null;
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasRows = Boolean(projects?.length);
  const undoKeys = useTimelineUndo();

  const dates = useMemo(() => {
    const parsed: Date[] = [];
    for (const project of projects ?? []) {
      const projectStart = parseDate(project.startDate);
      const projectTarget = parseDate(project.targetDate);
      if (projectStart) parsed.push(projectStart);
      if (projectTarget) parsed.push(projectTarget);
      for (const milestone of project.milestones) {
        const milestoneStart = parseDate(milestone.startDate);
        const milestoneTarget = parseDate(milestone.targetDate);
        if (milestoneStart) parsed.push(milestoneStart);
        if (milestoneTarget) parsed.push(milestoneTarget);
      }
    }
    return parsed;
  }, [projects]);

  const baseRange = useMemo<TimelineRange>(
    // Projects without a date still need a range to be laid out on.
    () => buildTimelineRange(dates.length ? dates : [new Date()], zoom),
    [dates, zoom],
  );
  const range = useGrowingRange(scrollRef, baseRange, zoom, hasRows);
  const width = timelineWidth(range, zoom);
  const scrollToToday = useScrollToToday(scrollRef, range, zoom);
  useDragToPan(scrollRef, hasRows);

  const detailsProject =
    projects?.find((project) => project.id === details?.projectId) ?? null;

  const toggle = (projectId: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });

  if (isLoading) {
    return (
      <div className="flex flex-col px-4">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex h-16 items-center gap-3 border-border/50 border-b px-1"
          >
            <Skeleton className="size-4 rounded-sm" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 flex-1" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p role="alert" className="p-6 text-muted-foreground text-sm">
        {t("workspace:roadmap.loadError")}
      </p>
    );
  }

  if (!projects?.length) {
    return (
      <Empty className="min-h-[60vh]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartGantt />
          </EmptyMedia>
          <EmptyTitle>{t("workspace:roadmap.empty")}</EmptyTitle>
          <EmptyDescription>
            {t("workspace:roadmap.noMilestonesHint")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
        <TimelineZoomSelect value={zoom} onChange={setZoom} />
        <Button variant="outline" size="sm" onClick={() => scrollToToday()}>
          {t("tasks:milestones.today")}
        </Button>
        <span className="ml-auto hidden text-muted-foreground text-xs md:inline">
          {t("workspace:roadmap.timelineHint", { undo: undoKeys })}
        </span>
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 cursor-grab overflow-auto data-[panning]:cursor-grabbing"
      >
        <div style={{ width: ROADMAP_LABEL_WIDTH + width }}>
          <div className="sticky top-0 z-30 flex bg-background">
            <div
              className="sticky left-0 z-40 flex shrink-0 cursor-default items-center gap-2 border-border border-r border-b bg-background px-3 text-muted-foreground text-xs font-medium"
              style={{ width: ROADMAP_LABEL_WIDTH }}
            >
              {t("workspace:roadmap.title")}
            </div>
            <div className="relative" style={{ width }}>
              <TimelineHeader range={range} zoom={zoom} width={width} />
            </div>
          </div>
          <div className="relative">
            {/* Month lines and today run behind every row, expanded or not. */}
            <div
              className="pointer-events-none absolute inset-y-0"
              style={{ left: ROADMAP_LABEL_WIDTH, width }}
            >
              <TimelineGrid range={range} zoom={zoom} />
              <TimelineTodayLine range={range} zoom={zoom} />
            </div>
            {projects.map((project) => (
              <RoadmapProjectGroup
                key={project.id}
                project={project}
                range={range}
                zoom={zoom}
                width={width}
                expanded={expanded.has(project.id)}
                onToggle={() => toggle(project.id)}
                onOpenTask={onOpenTask}
                onOpenDetails={() =>
                  setDetails({ projectId: project.id, milestoneId: null })
                }
                onOpenMilestone={(milestoneId) =>
                  setDetails({ projectId: project.id, milestoneId })
                }
              />
            ))}
          </div>
        </div>
      </div>
      <RoadmapProjectSheet
        workspaceId={workspaceId}
        project={details && !details.milestoneId ? detailsProject : null}
        onClose={() => setDetails(null)}
        onOpenMilestone={(milestoneId) =>
          setDetails((current) => current && { ...current, milestoneId })
        }
      />
      <RoadmapMilestoneSheet
        project={details?.milestoneId ? detailsProject : null}
        milestoneId={details?.milestoneId ?? null}
        onClose={() => setDetails(null)}
        onSelectMilestone={(milestoneId) =>
          setDetails((current) => current && { ...current, milestoneId })
        }
        onOpenTask={onOpenTask}
      />
    </div>
  );
}
