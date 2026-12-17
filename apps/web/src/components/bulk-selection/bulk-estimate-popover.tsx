import { Triangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EstimatePickerContent } from "@/components/task/estimate-picker-content";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { barIconButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import {
  type BulkPopoverControlProps,
  useBulkPopoverState,
} from "./use-bulk-popover-state";

type BulkEstimatePopoverProps = BulkPopoverControlProps & {
  onSelect: (estimate: number | null) => void;
  returnFocus?: () => HTMLElement | null;
};

export function BulkEstimatePopover({
  onSelect,
  onDismiss,
  onOpenStateChange,
  returnFocus,
  disabled = false,
  forceClose = false,
}: BulkEstimatePopoverProps) {
  const { t } = useTranslation();
  const { open, onOpenChange, close, openedByRequest } = useBulkPopoverState({
    picker: "estimate",
    disabled,
    forceClose,
    onDismiss,
    onOpenStateChange,
  });
  const label = t("tasks:estimate.label");

  const select = (value: number | null) => {
    close();
    onSelect(value);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <BarTooltip label={label} shortcutId="setEstimate" disabled={open}>
        <PopoverTrigger
          render={
            <button
              type="button"
              disabled={disabled}
              className={barIconButtonClass}
            />
          }
        >
          <Triangle />
          <span className="sr-only">{label}</span>
        </PopoverTrigger>
      </BarTooltip>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-60 p-0"
        finalFocus={() => (openedByRequest() && returnFocus?.()) || true}
      >
        <EstimatePickerContent
          value={undefined}
          onSelect={select}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  );
}
