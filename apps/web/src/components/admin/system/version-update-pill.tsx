import { useState } from "react";
import { useTranslation } from "react-i18next";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { useAdminSystemUpdates } from "@/hooks/queries/admin/use-admin-system-updates";
import { useDismissedUpdateVersion } from "./update-dismissal";
import { UpdateServerDialog } from "./update-server-dialog";

export function VersionUpdatePill() {
  const { t } = useTranslation();
  const { can } = useAdminAccess();
  const canApply = can("instance:settings");
  const { data: updates } = useAdminSystemUpdates();
  const dismissedVersion = useDismissedUpdateVersion();
  const [dialogOpen, setDialogOpen] = useState(false);

  const latest = updates?.latestRelease;
  const showInlinePill = Boolean(
    canApply &&
    updates?.updateAvailable &&
    latest &&
    dismissedVersion === latest.version,
  );

  if (!showInlinePill && !dialogOpen) {
    return null;
  }

  return (
    <>
      {showInlinePill && latest ? (
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          aria-label={t("settings:adminSystem.instance.updates.openDialog", {
            version: latest.version,
          })}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-success/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-success-foreground tabular-nums transition-[background-color,scale] duration-150 ease-out hover:bg-success/20 active:scale-[0.97]"
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-success"
          />
          <span>v{latest.version}</span>
        </button>
      ) : null}

      {dialogOpen ? (
        <UpdateServerDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          updates={updates}
          canApply={canApply}
        />
      ) : null}
    </>
  );
}
