import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { MilestoneDates } from "@/components/milestones/milestone-dates";
import { MilestoneDetailsSection } from "@/components/milestones/milestone-details-section";
import { MilestoneProgressBar } from "@/components/milestones/milestone-progress-bar";
import { milestoneState } from "@/components/timeline/milestone-state";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import icons from "@/constants/project-icons";
import { cn } from "@/lib/cn";
import type { RoadmapProject } from "@/types/milestone";

type RoadmapProjectSheetProps = {
  workspaceId: string;
  /** The project shown; null closes the panel. */
  project: RoadmapProject | null;
  onClose: () => void;
  onOpenMilestone: (milestoneId: string) => void;
};

const STATE_DOT = {
  open: "border-muted-foreground bg-background",
  completed: "border-emerald-500 bg-emerald-500",
  overdue: "border-red-500 bg-red-500/20",
} as const;

/**
 * A project on the roadmap, in a side panel: its dates and progress, and its
 * milestones, each of which opens the milestone details. "Open project"
 * goes to the project's milestone timeline.
 */
export function RoadmapProjectSheet({
  workspaceId,
  project,
  onClose,
  onOpenMilestone,
}: RoadmapProjectSheetProps) {
  const { t } = useTranslation();
  // Keeps the content on screen while the panel slides out.
  const lastShown = useRef(project);
  if (project) lastShown.current = project;
  const shown = project ?? lastShown.current;
  if (!shown) return null;
  const ProjectIcon = icons[shown.icon as keyof typeof icons] || icons.Layout;

  return (
    <Sheet open={project !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetPopup side="right" className="max-w-md">
        <SheetHeader className="gap-3 pr-14">
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <ProjectIcon aria-hidden="true" className="size-3.5" />
            {t("workspace:roadmap.details.project")}
          </div>
          <SheetTitle className="text-balance text-lg leading-snug">
            {shown.name}
          </SheetTitle>
          <SheetDescription render={<div />}>
            <MilestoneDates
              startDate={shown.startDate}
              targetDate={shown.targetDate}
              isOverdue={false}
            />
          </SheetDescription>
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              render={
                <Link
                  to="/dashboard/workspace/$workspaceId/project/$projectId/milestones"
                  params={{ workspaceId, projectId: shown.id }}
                  search={{ mode: "timeline" }}
                />
              }
            >
              <ExternalLink aria-hidden="true" />
              {t("workspace:roadmap.details.openProject")}
            </Button>
          </div>
        </SheetHeader>

        <SheetPanel className="flex flex-col gap-6">
          <MilestoneDetailsSection
            title={t("tasks:milestones.details.progress")}
          >
            <MilestoneProgressBar progress={shown.progress} />
          </MilestoneDetailsSection>

          <MilestoneDetailsSection
            title={t("workspace:roadmap.details.milestones")}
            aside={shown.milestones.length || null}
          >
            {shown.milestones.length ? (
              <ul className="flex flex-col overflow-hidden rounded-lg border">
                {shown.milestones.map((milestone) => {
                  const state = milestoneState(milestone);
                  const { completed, total } = milestone.progress;
                  return (
                    <li key={milestone.id} className="border-b last:border-b-0">
                      <button
                        type="button"
                        onClick={() => onOpenMilestone(milestone.id)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:bg-accent/50"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 shrink-0 rotate-45 rounded-[1px] border",
                            STATE_DOT[state],
                          )}
                        />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate font-medium text-sm">
                            {milestone.name}
                          </span>
                          <MilestoneDates
                            startDate={milestone.startDate}
                            targetDate={milestone.targetDate}
                            isOverdue={state === "overdue"}
                          />
                        </span>
                        {total > 0 ? (
                          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                            {completed}/{total}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t("workspace:roadmap.noMilestones")}
              </p>
            )}
          </MilestoneDetailsSection>
        </SheetPanel>
      </SheetPopup>
    </Sheet>
  );
}
