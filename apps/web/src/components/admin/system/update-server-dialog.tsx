import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  RocketIcon,
  ShieldCheckIcon,
  TerminalIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import { useApplyAdminSystemUpdate } from "@/hooks/mutations/admin/use-apply-admin-system-update";
import { DEFAULT_KANEO_GITHUB_REPO } from "@/hooks/queries/admin/self-update-state";
import { useServerUpdateWatcher } from "@/hooks/use-server-update-watcher";
import { formatDateTime } from "@/lib/format";
import { ReleaseNotesPreview } from "./release-notes-preview";
import { UpdateProgressStepper } from "./update-progress-stepper";

type UpdateServerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  updates: AdminSystemUpdates | undefined;
  canApply: boolean;
};

export function UpdateServerDialog({
  open,
  onOpenChange,
  updates,
  canApply,
}: UpdateServerDialogProps) {
  const { t, i18n } = useTranslation();
  const applyMutation = useApplyAdminSystemUpdate();
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [sessionTargetVersion, setSessionTargetVersion] = useState<
    string | null
  >(null);
  // Freeze the starting version while the dialog stays open so the header pill
  // never flickers between old and new replicas during a rolling handoff.
  const [openedFromVersion, setOpenedFromVersion] = useState<string | null>(
    () => updates?.currentVersion ?? null,
  );
  const watcher = useServerUpdateWatcher(updates, { enabled: open });

  useEffect(() => {
    if (!open) {
      setOpenedFromVersion(null);
      setSessionTargetVersion(null);
      return;
    }
    setOpenedFromVersion((prev) => prev ?? updates?.currentVersion ?? null);
  }, [open, updates?.currentVersion]);

  const release = updates?.latestRelease;
  const selfUpdate = updates?.selfUpdate;
  const isRollingOut = watcher.isRollingOut;
  const isFinished = watcher.isCompleted;
  const isPriorFailure =
    !isRollingOut &&
    !isFinished &&
    (selfUpdate?.status === "failed" || selfUpdate?.status === "rolled_back") &&
    Boolean(
      selfUpdate.targetVersion &&
      (selfUpdate.targetVersion === sessionTargetVersion ||
        selfUpdate.targetVersion === release?.version),
    );
  const isFailure = watcher.isFailure || isPriorFailure;
  const showStepper = isRollingOut || isFinished || isFailure;

  const displayCurrentVersion =
    openedFromVersion ?? updates?.currentVersion ?? null;
  const targetVersion = showStepper
    ? (watcher.targetVersion ??
      selfUpdate?.targetVersion ??
      release?.version ??
      displayCurrentVersion)
    : (release?.version ?? displayCurrentVersion);
  const stepperStatus = isFinished
    ? "completed"
    : (watcher.phase ?? selfUpdate?.status ?? "pulling");
  const stepperPhaseDetail =
    watcher.phase !== null
      ? watcher.phaseDetail
      : (selfUpdate?.phaseDetail ?? null);
  const stepperError =
    watcher.phase !== null ? watcher.error : (selfUpdate?.error ?? null);

  const manualCommand = release
    ? `KANEO_IMAGE_TAG=${release.version} docker compose pull && KANEO_IMAGE_TAG=${release.version} docker compose up -d`
    : "docker compose pull && docker compose up -d";

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(manualCommand);
      setCopiedCommand(true);
      window.setTimeout(() => setCopiedCommand(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure contexts.
    }
  };

  const handleApply = () => {
    if (!release) return;
    setSessionTargetVersion(release.version);
    applyMutation.mutate(release.version);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              <span>v{displayCurrentVersion ?? "—"}</span>
              {targetVersion && targetVersion !== displayCurrentVersion ? (
                <>
                  <ArrowRightIcon className="size-3" aria-hidden="true" />
                  <span className="font-medium text-foreground">
                    v{targetVersion}
                  </span>
                </>
              ) : null}
            </span>
            {release?.publishedAt ? (
              <span className="text-xs text-muted-foreground">
                {t("settings:adminSystem.instance.updates.publishedAt", {
                  time: formatDateTime(release.publishedAt, i18n.language),
                })}
              </span>
            ) : null}
          </div>
          <DialogTitle className="text-lg">
            {release?.name ||
              (targetVersion
                ? `Kaneo v${targetVersion}`
                : t("settings:adminSystem.instance.version"))}
          </DialogTitle>
          <DialogDescription>
            {updates?.repository ?? DEFAULT_KANEO_GITHUB_REPO}
            {release?.htmlUrl ? (
              <>
                {" · "}
                <a
                  href={release.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 hover:opacity-80"
                >
                  <span>
                    {t("settings:adminSystem.instance.updates.viewRelease")}
                  </span>
                  <ExternalLinkIcon className="size-3" aria-hidden="true" />
                </a>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <DialogPanel className="space-y-4">
          {showStepper && targetVersion ? (
            <UpdateProgressStepper
              status={stepperStatus}
              targetVersion={targetVersion}
              phaseDetail={stepperPhaseDetail}
              error={stepperError}
              elapsedSeconds={watcher.elapsedSeconds}
            />
          ) : (
            <>
              {release ? (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-border/80 bg-muted/35 p-3.5">
                  <ReleaseNotesPreview notes={release.notes} />
                </div>
              ) : null}

              {selfUpdate?.configured ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-success/25 bg-success/8 p-3 text-xs">
                  <ShieldCheckIcon
                    className="mt-0.5 size-4 shrink-0 text-success-foreground"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {t(
                        "settings:adminSystem.instance.updates.zeroDowntimeTitle",
                      )}
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {t(
                        "settings:adminSystem.instance.updates.zeroDowntimeDescription",
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-border/80 bg-muted/40 p-3 text-xs">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <TerminalIcon className="size-3.5" aria-hidden="true" />
                    <span>
                      {t(
                        "settings:adminSystem.instance.updates.manualFallbackTitle",
                      )}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    {t(
                      "settings:adminSystem.instance.updates.manualFallbackDescription",
                    )}
                  </p>
                  <div className="flex items-center gap-2 rounded-md border border-border/80 bg-background px-2.5 py-1.5">
                    <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-foreground">
                      {manualCommand}
                    </code>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => void handleCopyCommand()}
                    >
                      {copiedCommand ? (
                        <CheckIcon className="size-3.5 text-success-foreground" />
                      ) : (
                        <CopyIcon className="size-3.5" />
                      )}
                      <span>
                        {copiedCommand
                          ? t(
                              "settings:adminSystem.instance.updates.commandCopied",
                            )
                          : t(
                              "settings:adminSystem.instance.updates.copyCommand",
                            )}
                      </span>
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {isFinished && watcher.reloadCountdown !== null ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              {t("settings:adminSystem.instance.updates.reloadingIn", {
                seconds: watcher.reloadCountdown,
              })}
            </p>
          ) : null}
        </DialogPanel>

        <DialogFooter>
          {isFinished ? (
            <>
              {watcher.reloadCountdown !== null ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={watcher.cancelAutoReload}
                >
                  {t("settings:adminSystem.instance.updates.cancelAutoReload")}
                </Button>
              ) : (
                <DialogClose render={<Button variant="ghost" size="sm" />}>
                  {t("settings:adminSystem.instance.updates.close")}
                </DialogClose>
              )}
              <Button type="button" size="sm" onClick={watcher.reloadNow}>
                <RefreshCwIcon aria-hidden="true" />
                {t("settings:adminSystem.instance.updates.reloadNow")}
              </Button>
            </>
          ) : (
            <>
              <DialogClose render={<Button variant="ghost" size="sm" />}>
                {isRollingOut
                  ? t("settings:adminSystem.instance.updates.close")
                  : t("settings:adminSystem.instance.updates.later")}
              </DialogClose>
              {canApply &&
              updates?.updateAvailable &&
              release &&
              selfUpdate?.configured &&
              !isRollingOut ? (
                <Button
                  type="button"
                  size="sm"
                  loading={applyMutation.isPending}
                  onClick={handleApply}
                >
                  <RocketIcon aria-hidden="true" />
                  {isFailure
                    ? t("settings:adminSystem.instance.updates.retry")
                    : t("settings:adminSystem.instance.updates.applyAction", {
                        version: release.version,
                      })}
                </Button>
              ) : null}
            </>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
