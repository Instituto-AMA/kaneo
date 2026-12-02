import { useNavigate } from "@tanstack/react-router";
import { IterationCw, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";

type CycleEmptyStateProps = {
  projectId: string;
};

export function CycleEmptyState({ projectId }: CycleEmptyStateProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canUpdateProjects } = useWorkspacePermission();

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty className="max-w-md">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <IterationCw />
          </EmptyMedia>
          <EmptyTitle>{t("tasks:cycles.disabledTitle")}</EmptyTitle>
          <EmptyDescription>
            {t("tasks:cycles.disabledDescription")}
          </EmptyDescription>
        </EmptyHeader>
        {canUpdateProjects() && (
          <EmptyContent>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                navigate({
                  to: "/dashboard/settings/projects/$projectId/cycles",
                  params: { projectId },
                })
              }
            >
              <Settings />
              {t("tasks:cycles.openSettings")}
            </Button>
          </EmptyContent>
        )}
      </Empty>
    </div>
  );
}
