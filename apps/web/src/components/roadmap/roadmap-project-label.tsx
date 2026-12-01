import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import icons from "@/constants/project-icons";
import type { RoadmapProject } from "@/types/milestone";

type RoadmapProjectLabelProps = {
  project: RoadmapProject;
  workspaceId: string;
};

export function RoadmapProjectLabel({
  project,
  workspaceId,
}: RoadmapProjectLabelProps) {
  const { t } = useTranslation();
  const ProjectIcon =
    icons[project.icon as keyof typeof icons] || icons.Layout;

  return (
    <Link
      to="/dashboard/workspace/$workspaceId/project/$projectId/milestones"
      params={{ workspaceId, projectId: project.id }}
      search={{ mode: "timeline" }}
      aria-label={t("workspace:roadmap.openProject", { name: project.name })}
      className="flex h-16 items-center gap-2 border-border border-b px-3 hover:bg-accent/50"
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
  );
}
