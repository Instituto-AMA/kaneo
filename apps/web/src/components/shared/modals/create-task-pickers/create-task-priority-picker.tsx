import { Check } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { getPriorityIcon } from "@/lib/priority";

export type TaskPriority = "no-priority" | "low" | "medium" | "high" | "urgent";

type CreateTaskPriorityPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: TaskPriority;
  onChange: (value: TaskPriority) => void;
};

export function CreateTaskPriorityPicker({
  open,
  onOpenChange,
  value,
  onChange,
}: CreateTaskPriorityPickerProps) {
  const { t } = useTranslation();

  const priorityOptions = useMemo(
    () =>
      (["no-priority", "low", "medium", "high", "urgent"] as const).map(
        (priorityValue) => ({
          value: priorityValue,
          label: t(`tasks:priority.${priorityValue}`),
        }),
      ),
    [t],
  );

  const selectedPriority = priorityOptions.find((p) => p.value === value);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            value !== "no-priority" && "bg-accent/30 text-foreground",
          )}
        >
          {getPriorityIcon(value)}
          <span>
            {selectedPriority
              ? selectedPriority.label
              : t("common:modals.createTask.priority")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-1" align="start">
        <div className="space-y-0.5">
          {priorityOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/50 focus-visible:bg-accent/50"
              onClick={() => {
                onChange(option.value);
                onOpenChange(false);
              }}
            >
              {getPriorityIcon(option.value)}
              <span className="text-sm">{option.label}</span>
              {value === option.value && <Check className="ml-auto h-4 w-4" />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
