import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import WorkspaceLayout from "@/components/common/workspace-layout";
import { InsightsView } from "@/components/insights/insights-view";
import PageTitle from "@/components/page-title";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/insights",
)({
  component: InsightsRoute,
});

function InsightsRoute() {
  const { t } = useTranslation();
  const { workspaceId } = Route.useParams();

  return (
    <>
      <PageTitle title={t("workspace:insights.pageTitle")} />
      <WorkspaceLayout title={t("workspace:insights.pageTitle")}>
        <InsightsView workspaceId={workspaceId} />
      </WorkspaceLayout>
    </>
  );
}
