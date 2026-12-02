import { useTranslation } from "react-i18next";
import useGetCycleSettings from "@/hooks/queries/cycle/use-get-cycle-settings";
import { ProjectScopeLink } from "./project-scope-link";
import type { ProjectView } from "./project-views";

type ProjectScopeToggleProps = {
  workspaceId: string;
  projectId: string;
  currentView: ProjectView;
  tasksView: ProjectView;
  onSelect: (view: ProjectView) => void;
};

export function ProjectScopeToggle({
  workspaceId,
  projectId,
  currentView,
  tasksView,
  onSelect,
}: ProjectScopeToggleProps) {
  const { t } = useTranslation();
  const { data: cycleSettings } = useGetCycleSettings(projectId);
  const onBacklog = currentView === "backlog";
  const onCycles = currentView === "cycles";
  const onMilestones = currentView === "milestones";
  const showCycles = Boolean(cycleSettings?.enabled) || onCycles;

  return (
    <nav
      aria-label={t("tasks:view.heading")}
      className="flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-border/80 bg-background p-0.5 dark:bg-input/32"
    >
      <ProjectScopeLink
        view={tasksView}
        currentView={currentView}
        workspaceId={workspaceId}
        projectId={projectId}
        active={!onBacklog && !onCycles && !onMilestones}
        onSelect={onSelect}
      >
        {t("tasks:title")}
      </ProjectScopeLink>
      <ProjectScopeLink
        view="backlog"
        currentView={currentView}
        workspaceId={workspaceId}
        projectId={projectId}
        active={onBacklog}
        onSelect={onSelect}
      >
        {t("tasks:view.backlog")}
      </ProjectScopeLink>
      {showCycles && (
        <ProjectScopeLink
          view="cycles"
          currentView={currentView}
          workspaceId={workspaceId}
          projectId={projectId}
          active={onCycles}
          onSelect={onSelect}
        >
          {t("tasks:view.cycles")}
        </ProjectScopeLink>
      )}
      <ProjectScopeLink
        view="milestones"
        currentView={currentView}
        workspaceId={workspaceId}
        projectId={projectId}
        active={onMilestones}
        onSelect={onSelect}
      >
        {t("tasks:view.milestones")}
      </ProjectScopeLink>
    </nav>
  );
}
