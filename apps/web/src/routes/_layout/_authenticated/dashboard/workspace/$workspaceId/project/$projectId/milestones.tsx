import {
  createFileRoute,
  retainSearchParams,
  useNavigate,
} from "@tanstack/react-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import ProjectLayout from "@/components/common/project-layout";
import {
  type MilestonesMode,
  parseMilestonesMode,
} from "@/components/milestones/milestones-mode";
import { MilestonesToolbar } from "@/components/milestones/milestones-toolbar";
import { MilestonesView } from "@/components/milestones/milestones-view";
import PageTitle from "@/components/page-title";
import { parseTaskLayout } from "@/components/project/views/project-views";
import TaskDetailsSheet from "@/components/task/task-details-sheet";
import type { TaskLayout } from "@/store/user-preferences";

type MilestonesSearchParams = {
  taskId?: string;
  returnTo?: TaskLayout;
  mode?: MilestonesMode;
};

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/milestones",
)({
  component: RouteComponent,
  validateSearch: (
    search: Record<string, unknown>,
  ): MilestonesSearchParams => ({
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
    returnTo: parseTaskLayout(search.returnTo),
    mode: parseMilestonesMode(search.mode),
  }),
  search: { middlewares: [retainSearchParams(["returnTo", "mode"])] },
});

function RouteComponent() {
  const { t } = useTranslation();
  const { projectId, workspaceId } = Route.useParams();
  const { taskId, returnTo, mode = "list" } = Route.useSearch();
  const navigate = useNavigate();

  const setMode = useCallback(
    (next: MilestonesMode) => {
      navigate({
        to: ".",
        search: (search: MilestonesSearchParams) => ({
          ...search,
          mode: next === "list" ? undefined : next,
        }),
        replace: true,
      });
    },
    [navigate],
  );

  const openTask = useCallback(
    (id: string) => {
      navigate({
        to: ".",
        search: (search: MilestonesSearchParams) => ({ ...search, taskId: id }),
      });
    },
    [navigate],
  );

  const closeTask = useCallback(() => {
    navigate({
      to: ".",
      search: (search: MilestonesSearchParams) => ({
        ...search,
        taskId: undefined,
      }),
      replace: true,
    });
  }, [navigate]);

  return (
    <ProjectLayout
      projectId={projectId}
      workspaceId={workspaceId}
      activeView="milestones"
      tasksReturnTo={returnTo}
      toolbar={
        <MilestonesToolbar
          projectId={projectId}
          mode={mode}
          onModeChange={setMode}
        />
      }
    >
      <PageTitle title={t("tasks:milestones.pageTitle")} />
      <div className="flex h-full min-h-0 flex-col">
        <MilestonesView
          workspaceId={workspaceId}
          projectId={projectId}
          mode={mode}
          onOpenTask={openTask}
        />
        <TaskDetailsSheet
          taskId={taskId}
          projectId={projectId}
          workspaceId={workspaceId}
          onClose={closeTask}
        />
      </div>
    </ProjectLayout>
  );
}
