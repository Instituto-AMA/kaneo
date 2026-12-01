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
import { useScrollToToday } from "@/components/timeline/use-scroll-to-today";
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
import { RoadmapProjectLabel } from "./roadmap-project-label";
import { RoadmapProjectRow } from "./roadmap-project-row";

const ROW_HEIGHT = 64;

type RoadmapViewProps = {
  workspaceId: string;
};

export function RoadmapView({ workspaceId }: RoadmapViewProps) {
  const { t } = useTranslation();
  const { data: projects, isLoading, isError } = useGetRoadmap(workspaceId);
  const [zoom, setZoom] = useState<TimelineZoom>("quarter");
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const range = useMemo<TimelineRange>(
    // Projects without a date still need a range to be laid out on.
    () => buildTimelineRange(dates.length ? dates : [new Date()], zoom),
    [dates, zoom],
  );
  const width = timelineWidth(range, zoom);
  const scrollToToday = useScrollToToday(scrollRef, range, zoom);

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
        <Button variant="outline" size="sm" onClick={scrollToToday}>
          {t("tasks:milestones.today")}
        </Button>
      </div>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        {/* One grid, so the left column and the track share every row height. */}
        <div
          className="grid min-w-max"
          style={{ gridTemplateColumns: "16rem max-content" }}
        >
          <div className="sticky left-0 z-30 flex items-center gap-2 border-border border-b border-r bg-background px-3 text-muted-foreground text-xs font-medium">
            {t("workspace:roadmap.title")}
          </div>
          <div className="relative" style={{ width }}>
            <TimelineHeader range={range} zoom={zoom} width={width} />
          </div>
          <div className="sticky left-0 z-20 flex flex-col border-border border-r bg-background">
            {projects.map((project) => (
              <RoadmapProjectLabel
                key={project.id}
                project={project}
                workspaceId={workspaceId}
              />
            ))}
          </div>
          <div className="relative" style={{ width }}>
            <TimelineGrid range={range} zoom={zoom} />
            <TimelineTodayLine
              range={range}
              zoom={zoom}
              height={projects.length * ROW_HEIGHT}
            />
            {projects.map((project) => (
              <RoadmapProjectRow
                key={project.id}
                project={project}
                range={range}
                zoom={zoom}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
