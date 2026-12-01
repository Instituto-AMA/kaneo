import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import WorkspaceLayout from "@/components/common/workspace-layout";
import PageTitle from "@/components/page-title";
import { RoadmapView } from "@/components/roadmap/roadmap-view";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/roadmap",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const { workspaceId } = Route.useParams();

  return (
    <>
      <PageTitle title={t("workspace:roadmap.pageTitle")} />
      <WorkspaceLayout title={t("workspace:roadmap.pageTitle")}>
        <RoadmapView workspaceId={workspaceId} />
      </WorkspaceLayout>
    </>
  );
}
