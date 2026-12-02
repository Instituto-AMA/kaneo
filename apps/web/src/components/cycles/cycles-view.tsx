import { useNavigate } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useGetCycleReport from "@/hooks/queries/cycle/use-get-cycle-report";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import type { CycleWithProgress } from "@/types/cycle";
import { CycleBreakdown } from "./cycle-breakdown";
import { CycleBurnupChart } from "./cycle-burnup-chart";
import { CycleEmptyState } from "./cycle-empty-state";
import { partitionProjectCycles } from "./cycle-format";
import { CycleHeader } from "./cycle-header";
import { CycleList } from "./cycle-list";
import { CycleOffBanner } from "./cycle-off-banner";
import { CycleStats } from "./cycle-stats";
import { CycleTaskList } from "./cycle-task-list";

const EMPTY_CYCLES: CycleWithProgress[] = [];

type CyclesViewProps = {
  projectId: string;
  selectedCycleId?: string;
  onSelectCycle: (cycleId: string) => void;
  onOpenTask: (taskId: string) => void;
};

export function CyclesView({
  projectId,
  selectedCycleId,
  onSelectCycle,
  onOpenTask,
}: CyclesViewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canUpdateProjects } = useWorkspacePermission();
  const cyclesQuery = useGetProjectCycles(projectId);
  const { data: board } = useGetTasks(projectId);

  const cycles = cyclesQuery.data?.cycles ?? EMPTY_CYCLES;
  const settings = cyclesQuery.data?.settings;
  const today =
    cyclesQuery.data?.today ?? new Date().toISOString().slice(0, 10);

  const activeCycle = useMemo(() => {
    if (cycles.length === 0) return null;
    if (selectedCycleId) {
      const match = cycles.find((c) => c.id === selectedCycleId);
      if (match) return match;
    }
    const { current, upcoming, closed } = partitionProjectCycles(cycles);
    return current ?? upcoming[0] ?? closed[0] ?? null;
  }, [cycles, selectedCycleId]);

  const reportQuery = useGetCycleReport(activeCycle?.id);

  const candidateTasks = useMemo(() => {
    if (!board || !activeCycle) return [];
    const planned = board.plannedTasks.filter(
      (task) => task.cycleId !== activeCycle.id,
    );
    const openBoard = board.columns
      .filter((col) => !col.isFinal)
      .flatMap((col) => col.tasks)
      .filter((task) => task.cycleId !== activeCycle.id);
    return [...planned, ...openBoard];
  }, [board, activeCycle]);

  if (cyclesQuery.isPending) {
    return (
      <div className="flex flex-1 gap-6 p-6">
        <Skeleton className="h-64 w-60 rounded-lg" />
        <div className="flex flex-1 flex-col gap-4">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (cyclesQuery.isError) {
    return (
      <div className="p-6 text-destructive-foreground text-sm" role="alert">
        {t("tasks:cycles.loadError")}
      </div>
    );
  }

  if (!settings?.enabled && cycles.length === 0) {
    return <CycleEmptyState projectId={projectId} />;
  }

  const displayedCycle = reportQuery.data?.cycle ?? activeCycle;
  const openCyclesSorted = cycles
    .filter((c) => c.status !== "closed")
    .sort((a, b) => a.number - b.number);
  const prevOpenCycle = displayedCycle
    ? (openCyclesSorted
        .filter((c) => c.number < displayedCycle.number)
        .slice(-1)[0] ?? null)
    : null;
  const hasFollowingCycles = displayedCycle
    ? openCyclesSorted.some((c) => c.number > displayedCycle.number)
    : false;
  const nextActiveCycle = displayedCycle
    ? (openCyclesSorted.find(
        (c) => !c.isOff && c.number > displayedCycle.number,
      ) ?? null)
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <CycleList
        cycles={cycles}
        selectedCycleId={activeCycle?.id}
        onSelectCycle={onSelectCycle}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7 md:py-5">
        {!settings?.enabled && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/30 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              {t("tasks:cycles.pausedHistoryBanner")}
            </span>
            {canUpdateProjects() && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  navigate({
                    to: "/dashboard/settings/projects/$projectId/cycles",
                    params: { projectId },
                  })
                }
              >
                <Settings />
                {t("tasks:cycles.openSettings")}
              </Button>
            )}
          </div>
        )}

        {displayedCycle ? (
          <div className="mx-auto flex max-w-4xl flex-col">
            <CycleHeader
              cycle={displayedCycle}
              today={today}
              projectSlug={board?.slug}
              candidateTasks={candidateTasks}
              minStartsOn={prevOpenCycle?.endsOn}
              hasFollowingCycles={hasFollowingCycles}
            />

            {displayedCycle.isOff ? (
              <CycleOffBanner
                cycle={displayedCycle}
                nextActiveCycle={nextActiveCycle}
              />
            ) : (
              <>
                <CycleStats cycle={displayedCycle} />

                {reportQuery.data && (
                  <>
                    <CycleBurnupChart
                      days={reportQuery.data.days}
                      series={reportQuery.data.series}
                      today={reportQuery.data.today}
                      targetScopePoints={displayedCycle.progress.scopePoints}
                    />
                    <CycleBreakdown breakdown={reportQuery.data.breakdown} />
                  </>
                )}

                <CycleTaskList
                  cycle={displayedCycle}
                  board={board}
                  outcomes={reportQuery.data?.outcomes ?? []}
                  onOpenTask={onOpenTask}
                />
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
