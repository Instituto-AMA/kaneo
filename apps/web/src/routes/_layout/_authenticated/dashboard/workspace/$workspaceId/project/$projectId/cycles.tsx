import {
  createFileRoute,
  retainSearchParams,
  useNavigate,
} from "@tanstack/react-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import ProjectLayout from "@/components/common/project-layout";
import { CyclesView } from "@/components/cycles/cycles-view";
import PageTitle from "@/components/page-title";
import { parseTaskLayout } from "@/components/project/views/project-views";
import TaskDetailsSheet from "@/components/task/task-details-sheet";
import type { TaskLayout } from "@/store/user-preferences";

type CyclesSearchParams = {
  cycleId?: string;
  taskId?: string;
  returnTo?: TaskLayout;
};

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/cycles",
)({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): CyclesSearchParams => ({
    cycleId: typeof search.cycleId === "string" ? search.cycleId : undefined,
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
    returnTo: parseTaskLayout(search.returnTo),
  }),
  search: { middlewares: [retainSearchParams(["returnTo", "cycleId"])] },
});

function RouteComponent() {
  const { t } = useTranslation();
  const { projectId, workspaceId } = Route.useParams();
  const { cycleId, taskId, returnTo } = Route.useSearch();
  const navigate = useNavigate();

  const selectCycle = useCallback(
    (nextCycleId: string) => {
      navigate({
        to: ".",
        search: (search: CyclesSearchParams) => ({
          ...search,
          cycleId: nextCycleId,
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
        search: (search: CyclesSearchParams) => ({ ...search, taskId: id }),
      });
    },
    [navigate],
  );

  const closeTask = useCallback(() => {
    navigate({
      to: ".",
      search: (search: CyclesSearchParams) => ({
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
      activeView="cycles"
      tasksReturnTo={returnTo}
    >
      <PageTitle title={t("tasks:cycles.pageTitle")} />
      <div className="flex h-full min-h-0 flex-col">
        <CyclesView
          projectId={projectId}
          selectedCycleId={cycleId}
          onSelectCycle={selectCycle}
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
