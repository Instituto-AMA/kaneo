import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import icons from "@/constants/project-icons";
import { cn } from "@/lib/cn";
import type { RoadmapProject } from "@/types/milestone";

type RoadmapProjectLabelProps = {
  project: RoadmapProject;
  workspaceId: string;
  expanded: boolean;
  onToggle: () => void;
};

export function RoadmapProjectLabel({
  project,
  workspaceId,
  expanded,
  onToggle,
}: RoadmapProjectLabelProps) {
  const { t } = useTranslation();
  const ProjectIcon = icons[project.icon as keyof typeof icons] || icons.Layout;

  return (
    <div className="flex h-full items-start gap-1 pt-3.5 pr-3 pl-1">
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
      <Link
        to="/dashboard/workspace/$workspaceId/project/$projectId/milestones"
        params={{ workspaceId, projectId: project.id }}
        search={{ mode: "timeline" }}
        aria-label={t("workspace:roadmap.openProject", { name: project.name })}
        className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-sm px-1 hover:bg-accent/50"
      >
        <ProjectIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <span className="min-w-0 flex-1 truncate text-sm">{project.name}</span>
        <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
          {t("workspace:roadmap.progress", {
            completed: project.progress.completed,
            total: project.progress.total,
          })}
        </span>
      </Link>
    </div>
  );
}
