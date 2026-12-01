import { ChevronRight, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import icons from "@/constants/project-icons";
import { cn } from "@/lib/cn";
import type { RoadmapProject } from "@/types/milestone";

type RoadmapProjectLabelProps = {
  project: RoadmapProject;
  expanded: boolean;
  onToggle: () => void;
  /** Opens the project's details panel. */
  onOpenDetails: () => void;
};

export function RoadmapProjectLabel({
  project,
  expanded,
  onToggle,
  onOpenDetails,
}: RoadmapProjectLabelProps) {
  const { t } = useTranslation();
  const ProjectIcon = icons[project.icon as keyof typeof icons] || icons.Layout;

  return (
    <div className="group/label flex h-full items-start gap-1 pt-3.5 pr-3 pl-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-expanded={expanded}
        aria-label={t(
          expanded
            ? "workspace:roadmap.collapseTasks"
            : "workspace:roadmap.expandTasks",
          { name: project.name },
        )}
        onClick={onToggle}
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform duration-150 ease-out",
            expanded && "rotate-90",
          )}
        />
      </Button>
      <button
        type="button"
        onClick={onOpenDetails}
        className="group/name flex h-8 min-w-0 flex-1 items-center gap-2 rounded-sm px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ProjectIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <span className="min-w-0 flex-1 truncate text-sm underline-offset-4 decoration-muted-foreground/60 group-hover/name:underline">
          {project.name}
        </span>
        <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
          {t("workspace:roadmap.progress", {
            completed: project.progress.completed,
            total: project.progress.total,
          })}
        </span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t("tasks:milestones.details.open", { name: project.name })}
        title={t("tasks:milestones.details.open", { name: project.name })}
        onClick={onOpenDetails}
        className="mt-1 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/label:opacity-100 focus-visible:opacity-100 hover:text-foreground pointer-coarse:opacity-100"
      >
        <ExternalLink aria-hidden="true" />
      </Button>
    </div>
  );
}
