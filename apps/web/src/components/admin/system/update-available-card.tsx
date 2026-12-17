import { ArrowRightIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { isSelfUpdateActive } from "@/hooks/queries/admin/self-update-state";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { useAdminSystemUpdates } from "@/hooks/queries/admin/use-admin-system-updates";
import {
  clearDismissedUpdateVersion,
  useDismissedUpdateVersion,
  writeDismissedUpdateVersion,
} from "./update-dismissal";
import { UpdateServerDialog } from "./update-server-dialog";

export function UpdateAvailableCard() {
  const { t } = useTranslation();
  const { can } = useAdminAccess();
  const canApply = can("instance:settings");
  const { data: updates } = useAdminSystemUpdates();
  const dismissedVersion = useDismissedUpdateVersion();
  const [dialogOpen, setDialogOpen] = useState(false);

  const release = updates?.latestRelease;
  const isActive = isSelfUpdateActive(updates);
  const targetVersion =
    updates?.selfUpdate.targetVersion ?? release?.version ?? null;

  const isDismissed =
    !isActive && Boolean(targetVersion && dismissedVersion === targetVersion);
  const showCard = Boolean(
    canApply &&
    updates &&
    (updates.updateAvailable || isActive) &&
    !isDismissed,
  );

  // Keep the dialog mounted while open even if background update checks flip
  // updateAvailable during a rolling replica handoff, preventing flicker and
  // preserving the auto-reload timer until completion.
  if (!showCard && !dialogOpen) {
    return null;
  }

  const handleDismiss = () => {
    if (!targetVersion) return;
    writeDismissedUpdateVersion(targetVersion);
  };

  const handleOpenDialog = () => {
    clearDismissedUpdateVersion();
    setDialogOpen(true);
  };

  return (
    <>
      {showCard && updates ? (
        <div
          data-testid="sidebar-update-card"
          className="relative rounded-lg border border-border/80 bg-card p-2.5 text-xs shadow-xs/5 transition-[opacity,transform] duration-200 ease-[var(--ease-out)] starting:translate-y-1 starting:scale-[0.97] starting:opacity-0 motion-reduce:transition-none"
        >
          {!isActive ? (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t("settings:adminSystem.instance.updates.dismiss")}
              className="touch-hitbox absolute top-2 right-2 rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <XIcon className="size-3" />
            </button>
          ) : null}

          <div className="flex items-center gap-2 pr-4 font-medium text-foreground">
            {isActive ? (
              <LoaderCircleIcon
                className="size-3.5 shrink-0 animate-spin text-info-foreground"
                aria-hidden="true"
              />
            ) : (
              <span
                className="relative flex size-2 shrink-0"
                aria-hidden="true"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
            )}
            <span className="truncate">
              {isActive && targetVersion
                ? t("settings:adminSystem.instance.updates.sidebarUpdating", {
                    version: targetVersion,
                  })
                : t("settings:adminSystem.instance.updates.sidebarHeading")}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            <span>v{updates.currentVersion ?? "—"}</span>
            {targetVersion ? (
              <>
                <ArrowRightIcon
                  className="size-3 shrink-0"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground">
                  v{targetVersion}
                </span>
              </>
            ) : null}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              className="flex-1"
              onClick={handleOpenDialog}
            >
              {isActive
                ? t("settings:adminSystem.instance.updates.sidebarUpdating", {
                    version: targetVersion ?? "",
                  })
                : t("settings:adminSystem.instance.updates.updateShort")}
            </Button>
            {!isActive ? (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={handleOpenDialog}
              >
                {t("settings:adminSystem.instance.updates.notesShort")}
              </Button>
            ) : null}
          </div>
        </div>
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
