import { IterationCw } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  formatCycleDateRange,
  previewCycleRanges,
} from "@/components/cycles/cycle-format";
import { errorMessage } from "@/components/project/error-message";
import { AutosaveNote } from "@/components/settings/autosave-note";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsNote } from "@/components/settings/settings-note";
import { SettingsPage } from "@/components/settings/settings-page";
import { SettingsRow } from "@/components/settings/settings-row";
import { SettingsRowsSkeleton } from "@/components/settings/settings-rows-skeleton";
import { SettingsSection } from "@/components/settings/settings-section";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import useUpdateCycleSettings from "@/hooks/mutations/cycle/use-update-cycle-settings";
import useGetCycleSettings from "@/hooks/queries/cycle/use-get-cycle-settings";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type { CycleCadence } from "@/types/cycle";

const CADENCES: CycleCadence[] = ["week", "two_weeks", "month"];
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;
const UPCOMING_COUNTS = [1, 2, 3, 4, 5, 6] as const;

function getSupportedTimeZones(current: string): string[] {
  const zones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : ["UTC"];
  const set = new Set(["UTC", current, ...zones]);
  return Array.from(set);
}

export function ProjectCycleSettings({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const { canUpdateProjects } = useWorkspacePermission();
  const canEdit = canUpdateProjects();
  const settingsQuery = useGetCycleSettings(projectId);
  const { mutateAsync: saveSettings } = useUpdateCycleSettings();

  const browserTimeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    [],
  );

  const settings = settingsQuery.data;
  const effectiveTimeZone =
    settings?.createdAt === null
      ? browserTimeZone
      : (settings?.timeZone ?? browserTimeZone);

  const timeZones = useMemo(
    () => getSupportedTimeZones(effectiveTimeZone),
    [effectiveTimeZone],
  );

  const preview = useMemo(
    () =>
      previewCycleRanges(
        {
          cadence: settings?.cadence ?? "two_weeks",
          startWeekday: settings?.startWeekday ?? 1,
          timeZone: effectiveTimeZone,
        },
        undefined,
        3,
      ),
    [settings?.cadence, settings?.startWeekday, effectiveTimeZone],
  );

  const update = async (
    patch: Parameters<typeof saveSettings>[0] extends infer P
      ? Omit<P, "projectId">
      : never,
  ) => {
    try {
      await saveSettings({
        projectId,
        ...(settings?.createdAt === null && !patch.timeZone
          ? { timeZone: browserTimeZone }
          : {}),
        ...patch,
      });
    } catch (error) {
      toast.error(errorMessage(error, t("settings:cycles.saveError")));
    }
  };

  const cadenceLabels: Record<CycleCadence, string> = {
    week: t("settings:cycles.cadenceOptions.week"),
    two_weeks: t("settings:cycles.cadenceOptions.twoWeeks"),
    month: t("settings:cycles.cadenceOptions.month"),
  };

  const weekdayLabels: Record<number, string> = {
    0: t("settings:cycles.weekdays.0"),
    1: t("settings:cycles.weekdays.1"),
    2: t("settings:cycles.weekdays.2"),
    3: t("settings:cycles.weekdays.3"),
    4: t("settings:cycles.weekdays.4"),
    5: t("settings:cycles.weekdays.5"),
    6: t("settings:cycles.weekdays.6"),
  };

  return (
    <SettingsPage
      title={t("settings:cycles.title")}
      description={t("settings:cycles.subtitle")}
      actions={<AutosaveNote />}
    >
      {settingsQuery.isPending || !settings ? (
        <SettingsCard>
          <SettingsRowsSkeleton rows={4} withDescription />
        </SettingsCard>
      ) : (
        <>
          <SettingsSection title={t("settings:cycles.configurationTitle")}>
            <SettingsCard>
              <SettingsRow
                title={t("settings:cycles.enableLabel")}
                description={t("settings:cycles.enableDescription")}
              >
                <Switch
                  checked={settings.enabled}
                  disabled={!canEdit}
                  aria-label={t("settings:cycles.enableLabel")}
                  onCheckedChange={(checked) =>
                    void update({ enabled: checked })
                  }
                />
              </SettingsRow>

              <SettingsRow
                stack
                title={t("settings:cycles.cadenceLabel")}
                description={t("settings:cycles.cadenceDescription")}
              >
                <Select
                  value={settings.cadence}
                  disabled={!canEdit}
                  onValueChange={(value) => {
                    if (
                      value === "week" ||
                      value === "two_weeks" ||
                      value === "month"
                    ) {
                      void update({ cadence: value });
                    }
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    className="sm:w-48"
                    aria-label={t("settings:cycles.cadenceLabel")}
                  >
                    <SelectValue>{cadenceLabels[settings.cadence]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CADENCES.map((cadence) => (
                      <SelectItem key={cadence} value={cadence}>
                        {cadenceLabels[cadence]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsRow>

              {settings.cadence !== "month" && (
                <SettingsRow
                  stack
                  title={t("settings:cycles.startWeekdayLabel")}
                  description={t("settings:cycles.startWeekdayDescription")}
                >
                  <Select
                    value={String(settings.startWeekday)}
                    disabled={!canEdit}
                    onValueChange={(value) => {
                      if (!value) return;
                      const parsed = Number(value);
                      if (parsed >= 0 && parsed <= 6) {
                        void update({ startWeekday: parsed });
                      }
                    }}
                  >
                    <SelectTrigger
                      size="sm"
                      className="sm:w-48"
                      aria-label={t("settings:cycles.startWeekdayLabel")}
                    >
                      <SelectValue>
                        {weekdayLabels[settings.startWeekday]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAYS.map((day) => (
                        <SelectItem key={day} value={String(day)}>
                          {weekdayLabels[day]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </SettingsRow>
              )}

              <SettingsRow
                stack
                title={t("settings:cycles.upcomingCountLabel")}
                description={t("settings:cycles.upcomingCountDescription")}
              >
                <Select
                  value={String(settings.upcomingCount)}
                  disabled={!canEdit}
                  onValueChange={(value) => {
                    if (!value) return;
                    const parsed = Number(value);
                    if (parsed >= 1 && parsed <= 6) {
                      void update({ upcomingCount: parsed });
                    }
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    className="sm:w-48"
                    aria-label={t("settings:cycles.upcomingCountLabel")}
                  >
                    <SelectValue>
                      {t("settings:cycles.upcomingCountValue", {
                        count: settings.upcomingCount,
                      })}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {UPCOMING_COUNTS.map((count) => (
                      <SelectItem key={count} value={String(count)}>
                        {t("settings:cycles.upcomingCountValue", { count })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsRow>

              <SettingsRow
                stack
                title={t("settings:cycles.timeZoneLabel")}
                description={t("settings:cycles.timeZoneDescription")}
              >
                <Select
                  value={effectiveTimeZone}
                  disabled={!canEdit}
                  onValueChange={(value) => {
                    if (value) void update({ timeZone: value });
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    className="sm:w-64"
                    aria-label={t("settings:cycles.timeZoneLabel")}
                  >
                    <SelectValue>{effectiveTimeZone}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {timeZones.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsRow>
            </SettingsCard>

            <SettingsNote icon={IterationCw}>
              {t("settings:cycles.carryOverNotice")}
            </SettingsNote>
          </SettingsSection>

          <SettingsSection
            title={t("settings:cycles.previewTitle")}
            description={t("settings:cycles.previewDescription")}
          >
            <SettingsCard>
              {preview.map((range, index) => (
                <SettingsRow
                  key={range.startsOn}
                  title={
                    index === 0
                      ? t("settings:cycles.previewCurrent")
                      : t("settings:cycles.previewUpcoming", { index })
                  }
                >
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {formatCycleDateRange(range.startsOn, range.endsOn)}
                  </span>
                </SettingsRow>
              ))}
            </SettingsCard>
          </SettingsSection>
        </>
      )}
    </SettingsPage>
  );
}
