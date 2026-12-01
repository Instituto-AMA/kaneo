import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MilestoneFormDialog } from "@/components/milestones/milestone-form-dialog";
import type { MilestonesMode } from "@/components/milestones/milestones-mode";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";

export type MilestonesToolbarProps = {
  projectId: string;
  mode: MilestonesMode;
  onModeChange: (mode: MilestonesMode) => void;
};

export function MilestonesToolbar({
  projectId,
  mode,
  onModeChange,
}: MilestonesToolbarProps) {
  const { t } = useTranslation();
  const { canUpdateProjects } = useWorkspacePermission();
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <ToggleGroup
        value={[mode]}
        onValueChange={(values) => {
          const next = values[0];
          if (next === "list" || next === "timeline") onModeChange(next);
        }}
        size="sm"
        aria-label={t("tasks:milestones.mode")}
        className="rounded-lg border border-input bg-background p-0.5 dark:bg-input/32"
      >
        <ToggleGroupItem value="list" className="h-7 px-2.5">
          {t("tasks:milestones.modeList")}
        </ToggleGroupItem>
        <ToggleGroupItem value="timeline" className="h-7 px-2.5">
          {t("tasks:milestones.modeTimeline")}
        </ToggleGroupItem>
      </ToggleGroup>
      {canUpdateProjects() ? (
        <Button type="button" size="sm" onClick={() => setCreating(true)}>
          <PlusIcon aria-hidden="true" />
          {t("tasks:milestones.new")}
        </Button>
      ) : null}
      <MilestoneFormDialog
        projectId={projectId}
        open={creating}
        onOpenChange={setCreating}
      />
    </div>
  );
}
