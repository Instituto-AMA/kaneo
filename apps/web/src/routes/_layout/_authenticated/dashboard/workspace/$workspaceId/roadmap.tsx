import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import WorkspaceLayout from "@/components/common/workspace-layout";
import PageTitle from "@/components/page-title";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import TaskDetailsSheet from "@/components/task/task-details-sheet";

type RoadmapSearchParams = {
  /** A task opened from an expanded project, and the project it lives in. */
  taskId?: string;
  taskProjectId?: string;
};

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/roadmap",
)({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): RoadmapSearchParams => ({
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
    taskProjectId:
      typeof search.taskProjectId === "string"
        ? search.taskProjectId
        : undefined,
  }),
});

function RouteComponent() {
  const { t } = useTranslation();
  const { workspaceId } = Route.useParams();
  const { taskId, taskProjectId } = Route.useSearch();
  const navigate = useNavigate();

  const openTask = useCallback(
    (projectId: string, id: string) => {
      navigate({
        to: ".",
        search: { taskId: id, taskProjectId: projectId },
      });
    },
    [navigate],
  );

  const closeTask = useCallback(() => {
    navigate({ to: ".", search: {}, replace: true });
  }, [navigate]);

  return (
    <>
      <PageTitle title={t("workspace:roadmap.pageTitle")} />
      <WorkspaceLayout title={t("workspace:roadmap.pageTitle")}>
        <RoadmapView workspaceId={workspaceId} onOpenTask={openTask} />
      </WorkspaceLayout>
      {taskProjectId ? (
        <TaskDetailsSheet
          taskId={taskId}
          projectId={taskProjectId}
          workspaceId={workspaceId}
          onClose={closeTask}
        />
      ) : null}
    </>
  );
}
