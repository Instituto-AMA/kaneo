import { useNavigate } from "@tanstack/react-router";
import { BarChart3 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import useGetWorkspaceInsights from "@/hooks/queries/cycle/use-get-workspace-insights";
import { cn } from "@/lib/cn";
import { InsightsFilters, type InsightsPeriodPreset } from "./insights-filters";
import { InsightsPersonTable } from "./insights-person-table";
import { InsightsProjectTable } from "./insights-project-table";
import { InsightsVelocityChart } from "./insights-velocity-chart";

type InsightsViewProps = {
  workspaceId: string;
};

export function InsightsView({ workspaceId }: InsightsViewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [preset, setPreset] = useState<InsightsPeriodPreset>("6");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);

  const insightsQuery = useGetWorkspaceInsights({
    workspaceId,
    from: preset === "custom" && from ? from : undefined,
    to: preset === "custom" && to ? to : undefined,
    lastCycles: preset !== "custom" ? Number(preset) : undefined,
    projectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
  });

  const toggleProject = (projectId: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId],
    );
  };

  const openCycle = (projectId: string, cycleId: string) => {
    navigate({
      to: "/dashboard/workspace/$workspaceId/project/$projectId/cycles",
      params: { workspaceId, projectId },
      search: { cycleId },
    });
  };

  const openProjectCycles = (projectId: string) => {
    navigate({
      to: "/dashboard/workspace/$workspaceId/project/$projectId/cycles",
      params: { workspaceId, projectId },
    });
  };

  if (insightsQuery.isPending && !insightsQuery.data) {
    return (
      <div className="flex flex-1 flex-col gap-5 p-6">
        <Skeleton className="h-9 w-72 rounded-lg" />
        <Skeleton className="h-60 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (insightsQuery.isError) {
    return (
      <div className="p-6 text-destructive-foreground text-sm" role="alert">
        {t("workspace:insights.loadError")}
      </div>
    );
  }

  const data = insightsQuery.data;
  const projects = data?.projects ?? [];
  const cycles = data?.cycles ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <InsightsFilters
        preset={preset}
        from={from}
        to={to}
        projects={projects}
        selectedProjectIds={selectedProjectIds}
        onPresetChange={setPreset}
        onDateRangeChange={(nextFrom, nextTo) => {
          setFrom(nextFrom);
          setTo(nextTo);
        }}
        onToggleProject={toggleProject}
        onClearProjects={() => setSelectedProjectIds([])}
      />

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto px-5 py-5 transition-opacity md:px-7",
          insightsQuery.isFetching && "opacity-70",
        )}
      >
        {cycles.length === 0 ? (
          <div className="flex h-full min-h-64 items-center justify-center">
            <Empty className="max-w-md">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BarChart3 />
                </EmptyMedia>
                <EmptyTitle>{t("workspace:insights.emptyTitle")}</EmptyTitle>
                <EmptyDescription>
                  {t("workspace:insights.emptyDescription")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <div className="mx-auto flex max-w-5xl flex-col">
            <InsightsVelocityChart cycles={cycles} onOpenCycle={openCycle} />
            <InsightsProjectTable
              rows={data?.byProject ?? []}
              onOpenProjectCycles={openProjectCycles}
            />
            <InsightsPersonTable rows={data?.byPerson ?? []} />
          </div>
        )}
      </div>
    </div>
  );
}
