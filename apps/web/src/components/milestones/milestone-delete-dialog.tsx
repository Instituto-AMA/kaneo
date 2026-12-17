import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { errorMessage } from "@/components/project/error-message";
import useDeleteMilestone from "@/hooks/mutations/milestone/use-delete-milestone";
import { toast } from "@/lib/toast";
import type { Milestone } from "@/types/milestone";

type MilestoneDeleteDialogProps = {
  projectId: string;
  milestone: Milestone | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
};

export function MilestoneDeleteDialog({
  projectId,
  milestone,
  open,
  onOpenChange,
  onDeleted,
}: MilestoneDeleteDialogProps) {
  const { t } = useTranslation();
  const { mutateAsync: deleteMilestone, isPending: deleting } =
    useDeleteMilestone();

  const confirmDelete = async () => {
    if (!milestone) return;

    try {
      await deleteMilestone({ id: milestone.id, projectId });
      toast.success(t("tasks:milestones.deleted"));
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.deleteError")));
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("tasks:milestones.deleteConfirm", {
        name: milestone?.name ?? "",
      })}
      description={t("tasks:milestones.deleteDescription")}
      confirmLabel={t("tasks:milestones.delete")}
      pendingLabel={t("common:actions.deleting")}
      pending={deleting}
      destructive
      onConfirm={() => void confirmDelete()}
    />
  );
}
