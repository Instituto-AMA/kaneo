import { Check, Filter } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CycleDateField } from "@/components/cycles/cycle-date-field";
import icons from "@/constants/project-icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/cn";

export type InsightsPeriodPreset = "3" | "6" | "12" | "custom";

type InsightsFiltersProps = {
  preset: InsightsPeriodPreset;
  from: string;
  to: string;
  projects: { id: string; name: string; slug: string; icon: string | null }[];
  selectedProjectIds: string[];
  onPresetChange: (preset: InsightsPeriodPreset) => void;
  onDateRangeChange: (from: string, to: string) => void;
  onToggleProject: (projectId: string) => void;
  onClearProjects: () => void;
};

export function InsightsFilters({
  preset,
  from,
  to,
  projects,
  selectedProjectIds,
  onPresetChange,
  onDateRangeChange,
  onToggleProject,
  onClearProjects,
}: InsightsFiltersProps) {
  const { t } = useTranslation();
  const [projectsOpen, setProjectsOpen] = useState(false);

  const presetLabels: Record<InsightsPeriodPreset, string> = {
    "3": t("workspace:insights.period.last3"),
    "6": t("workspace:insights.period.last6"),
    "12": t("workspace:insights.period.last12"),
    custom: t("workspace:insights.period.custom"),
  };

  const projectButtonLabel =
    selectedProjectIds.length === 0
      ? t("workspace:insights.allProjects")
      : t("workspace:insights.selectedProjects", {
          count: selectedProjectIds.length,
        });

  return (
    <div className="flex flex-wrap items-center gap-2 border-border/80 border-b px-5 py-2.5">
      <Select
        value={preset}
        onValueChange={(value) => {
          if (
            value === "3" ||
            value === "6" ||
            value === "12" ||
            value === "custom"
          ) {
            onPresetChange(value);
          }
        }}
      >
        <SelectTrigger
          size="sm"
          className="w-44"
          aria-label={t("workspace:insights.period.label")}
        >
          <SelectValue>{presetLabels[preset]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {(["3", "6", "12", "custom"] as const).map((item) => (
            <SelectItem key={item} value={item}>
              {presetLabels[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {preset === "custom" && (
        <div className="flex items-center gap-1.5 text-xs">
          <CycleDateField
            size="xs"
            clearable
            value={from}
            maxIso={to || undefined}
            placeholder={t("workspace:insights.period.from")}
            ariaLabel={t("workspace:insights.period.from")}
            onChange={(nextFrom) => onDateRangeChange(nextFrom, to)}
          />
          <span className="text-muted-foreground">–</span>
          <CycleDateField
            size="xs"
            clearable
            value={to}
            minIso={from || undefined}
            placeholder={t("workspace:insights.period.to")}
            ariaLabel={t("workspace:insights.period.to")}
            onChange={(nextTo) => onDateRangeChange(from, nextTo)}
          />
        </div>
      )}

      {projects.length > 0 && (
        <Popover open={projectsOpen} onOpenChange={setProjectsOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="xs">
              <Filter />
              {projectButtonLabel}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-1" align="start">
            <div className="max-h-64 overflow-y-auto">
              <button
                type="button"
                onClick={onClearProjects}
                className={cn(
                  "flex h-8 w-full items-center justify-between rounded-md px-2 text-left text-[13px] outline-none hover:bg-accent focus-visible:bg-accent",
                  selectedProjectIds.length === 0 && "font-medium",
                )}
              >
                <span>{t("workspace:insights.allProjects")}</span>
                {selectedProjectIds.length === 0 && (
                  <Check className="size-3.5 text-muted-foreground" />
                )}
              </button>
              <div className="my-1 h-px bg-border/60" />
              {projects.map((project) => {
                const Icon =
                  icons[project.icon as keyof typeof icons] || icons.Layout;
                const checked = selectedProjectIds.includes(project.id);
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => onToggleProject(project.id)}
                    className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] outline-none hover:bg-accent focus-visible:bg-accent"
                  >
                    <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      {project.name}
                    </span>
                    {checked && (
                      <Check className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
