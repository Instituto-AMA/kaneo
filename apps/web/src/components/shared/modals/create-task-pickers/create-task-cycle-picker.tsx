import { IterationCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  formatCycleDateRange,
  formatCycleTitle,
  partitionAssignableCycles,
} from "@/components/cycles/cycle-format";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useGetProjectCycles from "@/hooks/queries/cycle/use-get-project-cycles";
import { cn } from "@/lib/cn";

type CreateTaskCyclePickerProps = {
  projectId: string;
  value: string;
  onChange: (cycleId: string) => void;
};

export function CreateTaskCyclePicker({
  projectId,
  value,
  onChange,
}: CreateTaskCyclePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data, isPending } = useGetProjectCycles(
    projectId,
    Boolean(projectId),
  );

  // Hide the cycle picker when cycles are disabled for the chosen project.
  if (projectId && data && !data.settings.enabled) {
    return null;
  }

  const cycles = data?.cycles ?? [];
  const { current, upcoming } = partitionAssignableCycles(cycles);
  const cycleFallback = (num: number) =>
    t("tasks:cycles.numberedTitle", { number: num });

  const selectedCycle = value
    ? cycles.find((cycle) => cycle.id === value)
    : undefined;
  const selectedLabel = selectedCycle
    ? formatCycleTitle(selectedCycle, cycleFallback)
    : undefined;

  const hasAssignableCycles = Boolean(current) || upcoming.length > 0;

  const options: OptionMenuItem[] = [
    {
      value: "__none__",
      label: t("tasks:cycles.noCycle"),
      selected: !value,
      pinned: true,
    },
    ...(current
      ? [
          {
            value: current.id,
            label: `${t("tasks:cycles.current")} · ${formatCycleTitle(current, cycleFallback)}`,
            hint: formatCycleDateRange(current.startsOn, current.endsOn),
            icon: <IterationCw className="size-4" />,
            selected: value === current.id,
          },
        ]
      : []),
    ...upcoming.map((cycle, index) => ({
      value: cycle.id,
      label:
        index === 0
          ? `${t("tasks:cycles.next")} · ${formatCycleTitle(cycle, cycleFallback)}`
          : formatCycleTitle(cycle, cycleFallback),
      hint: formatCycleDateRange(cycle.startsOn, cycle.endsOn),
      icon: <IterationCw className="size-4" />,
      selected: value === cycle.id,
    })),
  ];

  const handleSelect = (next: string) => {
    setOpen(false);
    onChange(next === "__none__" ? "" : next);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            selectedLabel && "bg-accent/30 text-foreground",
          )}
        >
          <IterationCw className="size-3.5 shrink-0" />
          <span className="max-w-36 truncate">
            {selectedLabel ?? t("common:modals.createTask.cycle")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <OptionMenu
          label={t("common:modals.createTask.cycle")}
          placeholder={t("tasks:cycles.searchPlaceholder")}
          options={options}
          onSelect={handleSelect}
          status={
            !projectId
              ? t("common:modals.createTask.chooseProjectFirst")
              : isPending
                ? t("common:empty.loading")
                : !hasAssignableCycles
                  ? t("common:modals.createTask.noOpenCycles")
                  : undefined
          }
        />
      </PopoverContent>
    </Popover>
  );
}
