import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import PageTitle from "@/components/page-title";
import { ProjectCycleSettings } from "@/components/project/cycle-settings/project-cycle-settings";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/settings/projects/$projectId/cycles",
)({ component: CycleSettingsRoute });

function CycleSettingsRoute() {
  const { t } = useTranslation();
  const { projectId } = Route.useParams();

  return (
    <>
      <PageTitle title={t("settings:cycles.title")} />
      <ProjectCycleSettings key={projectId} projectId={projectId} />
    </>
  );
}
