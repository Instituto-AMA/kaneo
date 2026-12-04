import {
  ActivityIcon,
  DatabaseIcon,
  HardDriveIcon,
  LayersIcon,
  RadioIcon,
  RefreshCwIcon,
  RocketIcon,
  TagIcon,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsSection } from "@/components/settings/settings-section";
import { StatusBadge } from "@/components/settings/status-badge";
import { Button } from "@/components/ui/button";
import type { AdminSystemStatus } from "@/fetchers/admin/system-types";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { isSelfUpdateActive } from "@/hooks/queries/admin/self-update-state";
import { useAdminSystemUpdates } from "@/hooks/queries/admin/use-admin-system-updates";
import { cn } from "@/lib/cn";
import { formatUptime } from "./format-uptime";
import { ServiceStatusBadge } from "./service-status-badge";
import { SystemStatusRow } from "./system-status-row";
import { UpdateServerDialog } from "./update-server-dialog";
import { useInstanceDescriptions } from "./use-instance-descriptions";

type InstanceSectionProps = {
  system: AdminSystemStatus;
};

export function InstanceSection({ system }: InstanceSectionProps) {
  const { t } = useTranslation();
  const descriptions = useInstanceDescriptions(system);
  const { can } = useAdminAccess();
  const canApply = can("instance:settings");
  const {
    data: updates,
    isFetching: checkingUpdates,
    checkForUpdates,
  } = useAdminSystemUpdates();
  const [isManualCheck, setIsManualCheck] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const isActive = isSelfUpdateActive(updates);
  const latestRelease = updates?.latestRelease;
  const hasUpdate = Boolean(updates?.updateAvailable && latestRelease);

  const handleCheckUpdates = async () => {
    setIsManualCheck(true);
    try {
      await checkForUpdates();
    } finally {
      setIsManualCheck(false);
    }
  };

  return (
    <SettingsSection title={t("settings:adminSystem.instance.title")}>
      <SettingsCard>
        <SystemStatusRow
          icon={<TagIcon />}
          title={t("settings:adminSystem.instance.version")}
          status={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <StatusBadge tone="neutral">
                {system.version
                  ? `v${system.version}`
                  : t("settings:adminSystem.instance.versionUnknown")}
              </StatusBadge>

              {hasUpdate && latestRelease ? (
                <StatusBadge tone="success">
                  {t("settings:adminSystem.instance.updates.availableBadge", {
                    version: latestRelease.version,
                  })}
                </StatusBadge>
              ) : updates && !updates.releaseErrorCode ? (
                <StatusBadge tone="neutral">
                  {t("settings:adminSystem.instance.updates.upToDate")}
                </StatusBadge>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isManualCheck || checkingUpdates}
                onClick={() => void handleCheckUpdates()}
              >
                <RefreshCwIcon
                  aria-hidden="true"
                  className={cn(
                    (isManualCheck || checkingUpdates) && "animate-spin",
                  )}
                />
                {isManualCheck || checkingUpdates
                  ? t("settings:adminSystem.instance.updates.checking")
                  : t("settings:adminSystem.instance.updates.checkUpdates")}
              </Button>

              {canApply && (hasUpdate || isActive) ? (
                <Button
                  type="button"
                  size="xs"
                  onClick={() => setDialogOpen(true)}
                >
                  <RocketIcon aria-hidden="true" />
                  {isActive && updates?.selfUpdate.targetVersion
                    ? t(
                        "settings:adminSystem.instance.updates.sidebarUpdating",
                        {
                          version: updates.selfUpdate.targetVersion,
                        },
                      )
                    : t("settings:adminSystem.instance.updates.updateNow")}
                </Button>
              ) : null}
            </div>
          }
        />
        <SystemStatusRow
          icon={<ActivityIcon />}
          title={t("settings:adminSystem.instance.api")}
          description={t("settings:adminSystem.instance.apiDescription", {
            uptime: formatUptime(system.api.uptimeSeconds),
            node: system.api.nodeVersion,
          })}
          status={<ServiceStatusBadge status={system.api.status} />}
        />
        <SystemStatusRow
          icon={<DatabaseIcon />}
          title={t("settings:adminSystem.instance.database")}
          description={descriptions.databaseDescription}
          status={<ServiceStatusBadge status={system.database.status} />}
        />
        <SystemStatusRow
          icon={<RadioIcon />}
          title={t("settings:adminSystem.instance.realtime")}
          description={descriptions.realtimeDescription}
          status={<ServiceStatusBadge status={system.realtime.status} />}
        />
        <SystemStatusRow
          icon={<LayersIcon />}
          title={t("settings:adminSystem.instance.redis")}
          description={descriptions.redisDescription}
          status={<ServiceStatusBadge status={system.redis.status} />}
        />
        <SystemStatusRow
          icon={<HardDriveIcon />}
          title={t("settings:adminSystem.instance.storage")}
          description={descriptions.storageDescription}
          status={<ServiceStatusBadge status={system.storage.status} />}
        />
      </SettingsCard>

      {canApply && dialogOpen ? (
        <UpdateServerDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          updates={updates}
          canApply={canApply}
        />
      ) : null}
    </SettingsSection>
  );
}
