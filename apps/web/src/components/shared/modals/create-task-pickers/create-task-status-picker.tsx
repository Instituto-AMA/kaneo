import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  type StatusColumn,
  statusMenuOptions,
} from "@/components/task/menus/status-menu-options";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { getColumnIcon } from "@/lib/column";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";

type CreateTaskStatusPickerProps = {
  projectId: string;
  columns: StatusColumn[] | undefined;
  isPending: boolean;
  isError: boolean;
  value: string;
  onChange: (status: string) => void;
};

export function CreateTaskStatusPicker({
  projectId,
  columns,
  isPending,
  isError,
  value,
  onChange,
}: CreateTaskStatusPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const selectedColumn = columns?.find((col) => col.slug === value);
  const displayLabel = !projectId
    ? t("tasks:status.label")
    : getStatusDisplayLabel(value, selectedColumn?.name);

  const options = statusMenuOptions(columns, value, {
    includeBacklog: true,
    backlogLabel: t("tasks:status.planned"),
  });

  const statusText = !projectId
    ? t("common:modals.createTask.chooseProjectFirst")
    : isPending
      ? t("common:empty.loading")
      : isError
        ? t("common:modals.createTask.statusLoadError")
        : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            projectId && "bg-accent/30 text-foreground",
          )}
        >
          {getColumnIcon(
            projectId ? value : "to-do",
            selectedColumn?.isFinal,
            selectedColumn?.icon,
          )}
          <span className="max-w-36 truncate">{displayLabel}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="start">
        <OptionMenu
          label={t("tasks:status.label")}
          placeholder={t("tasks:bulk.statusPlaceholder")}
          options={options}
          status={statusText}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
