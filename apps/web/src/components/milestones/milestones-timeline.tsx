import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { parseDate } from "@/components/timeline/parse-date";
import { TimelineGrid } from "@/components/timeline/timeline-grid";
import { TimelineHeader } from "@/components/timeline/timeline-header";
import { TimelineTodayLine } from "@/components/timeline/timeline-today-line";
import { TimelineZoomSelect } from "@/components/timeline/timeline-zoom-select";
import {
  buildTimelineRange,
  dateToX,
  timelineWidth,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { useScrollToToday } from "@/components/timeline/use-scroll-to-today";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useLiveMilestones from "@/hooks/queries/milestone/use-live-milestones";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import type { MilestoneWithProgress } from "@/types/milestone";
import { MilestoneTimelineRow } from "./milestone-timeline-row";

export type MilestonesTimelineProps = {
  workspaceId: string;
  projectId: string;
  onOpenTask: (taskId: string) => void;
};

/** Height of one milestone row, in pixels. */
const ROW_HEIGHT = 48;

type DatedMilestone = {
  milestone: MilestoneWithProgress;
  start: Date | null;
  target: Date | null;
};

export function MilestonesTimeline({ projectId }: MilestonesTimelineProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<TimelineZoom>("month");
  // The left column has no header of its own, so it reserves the height the
  // timeline header takes to keep the names aligned with the rows.
  const [headerHeight, setHeaderHeight] = useState(0);

  const { data: milestones, isLoading, isError } = useLiveMilestones(projectId);
  const { canUpdateProjects } = useWorkspacePermission();
  const canEdit = canUpdateProjects();

  const dated = useMemo<DatedMilestone[]>(() => {
    const list: DatedMilestone[] = [];
    for (const milestone of milestones ?? []) {
      const start = parseDate(milestone.startDate);
      const target = parseDate(milestone.targetDate);
      if (!start && !target) continue;
      list.push({ milestone, start, target });
    }
    return list;
  }, [milestones]);

  const unscheduled = useMemo(
    () =>
      (milestones ?? []).filter(
        (milestone) =>
          !parseDate(milestone.startDate) && !parseDate(milestone.targetDate),
      ),
    [milestones],
  );

  const dates = useMemo(() => {
    const all: Date[] = [];
    for (const { start, target } of dated) {
      if (start) all.push(start);
      if (target) all.push(target);
    }
    if (all.length === 0) all.push(new Date());
    return all;
  }, [dated]);

  const range = useMemo(() => buildTimelineRange(dates, zoom), [dates, zoom]);
  const width = useMemo(() => timelineWidth(range, zoom), [range, zoom]);
  const scrollToToday = useScrollToToday(scrollRef, range, zoom);
  const isEmpty = (milestones?.length ?? 0) === 0;
  const hasTrack = !isLoading && !isError && !isEmpty;

  // The track mounts only once the milestones load, so the observer attaches
  // when it appears instead of on the first render.
  useEffect(() => {
    if (!hasTrack) return;
    const rows = rowsRef.current;
    const track = trackRef.current;
    if (!rows || !track) return;
    if (typeof ResizeObserver === "undefined") return;
    const update = () => setHeaderHeight(rows.offsetTop);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => observer.disconnect();
  }, [hasTrack]);

  const scrollToMilestone = (milestone: MilestoneWithProgress) => {
    const element = scrollRef.current;
    if (!element) return;
    const date =
      parseDate(milestone.startDate) ?? parseDate(milestone.targetDate);
    if (!date) return;
    element.scrollTo({
      left: Math.max(0, dateToX(date, range, zoom) - 16),
      behavior: "smooth",
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
        <TimelineZoomSelect value={zoom} onChange={setZoom} />
        <Button variant="outline" size="sm" onClick={() => scrollToToday()}>
          {t("tasks:milestones.today")}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2 p-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-destructive">
          {t("tasks:milestones.loadError")}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 p-6 text-center">
          <p className="text-sm font-medium text-foreground">
            {t("tasks:milestones.empty")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("tasks:milestones.emptyDescription")}
          </p>
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-start overflow-y-auto">
            <div className="sticky left-0 z-20 w-56 shrink-0 border-r bg-background">
              <div style={{ height: headerHeight }} />
              {dated.map(({ milestone }) => (
                <button
                  key={milestone.id}
                  type="button"
                  onClick={() => scrollToMilestone(milestone)}
                  className="flex h-12 w-full items-center truncate px-3 text-left text-sm text-foreground transition-colors hover:bg-accent/50"
                >
                  {milestone.name}
                </button>
              ))}
            </div>

            <div
              ref={scrollRef}
              className="min-h-0 min-w-0 flex-1 overflow-x-auto"
            >
              <div ref={trackRef} className="relative" style={{ width }}>
                <TimelineHeader range={range} zoom={zoom} width={width} />
                <div ref={rowsRef} className="relative">
                  <TimelineGrid range={range} zoom={zoom} />
                  <TimelineTodayLine
                    range={range}
                    zoom={zoom}
                    height={dated.length * ROW_HEIGHT}
                  />
                  {dated.map(({ milestone }) => (
                    <MilestoneTimelineRow
                      key={milestone.id}
                      milestone={milestone}
                      range={range}
                      zoom={zoom}
                      canEdit={canEdit}
                      width={width}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {unscheduled.length > 0 ? (
            <div className="border-t p-4">
              <p className="text-sm font-medium text-foreground">
                {t("tasks:milestones.unscheduled")}
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {unscheduled.map((milestone) => (
                  <li
                    key={milestone.id}
                    className="text-sm text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      {milestone.name}
                    </span>
                    <span className="ml-2 text-xs">
                      {t("tasks:milestones.unscheduledHint")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
