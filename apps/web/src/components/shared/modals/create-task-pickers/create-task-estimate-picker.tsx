import { Triangle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import { EstimatePickerContent } from "@/components/task/estimate-picker-content";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";

type CreateTaskEstimatePickerProps = {
  value: number | null;
  onChange: (estimate: number | null) => void;
};

export function CreateTaskEstimatePicker({
  value,
  onChange,
}: CreateTaskEstimatePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            value !== null && "bg-accent/30 text-foreground",
          )}
        >
          <Triangle className="size-3.5 shrink-0" />
          <span className="tabular-nums">
            {value !== null
              ? t("tasks:estimate.pointsCount", { count: value })
              : t("tasks:estimate.label")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <EstimatePickerContent
          value={value}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
