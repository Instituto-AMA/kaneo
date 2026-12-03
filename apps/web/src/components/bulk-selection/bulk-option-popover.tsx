import { type ReactNode, useState } from "react";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import type { ShortcutId } from "@/lib/shortcuts/catalog";
import { barButtonClass, barIconButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import type { BulkPicker } from "./bulk-request-store";
import { useBulkPickerRequest } from "./use-bulk-picker-request";

type BulkOptionPopoverProps = {
  icon: ReactNode;
  label: string;
  placeholder: string;
  options: OptionMenuItem[];
  onSelect: (value: string) => void;
  className?: string;
  picker?: BulkPicker;
  shortcutId?: ShortcutId;
  showLabel?: boolean;
  onDismiss?: () => void;
  returnFocus?: () => HTMLElement | null;
};

export function BulkOptionPopover({
  icon,
  label,
  placeholder,
  options,
  onSelect,
  className,
  picker,
  shortcutId,
  showLabel = false,
  onDismiss,
  returnFocus,
}: BulkOptionPopoverProps) {
  const [open, setOpen] = useState(false);
  const { openedByRequest, openedManually } = useBulkPickerRequest(
    picker,
    setOpen,
  );

  const select = (value: string) => {
    setOpen(false);
    onSelect(value);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          openedManually();
          return;
        }
        onDismiss?.();
      }}
    >
      <BarTooltip
        label={label}
        shortcutId={shortcutId}
        onlyWhenCompact={showLabel}
      >
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(
                showLabel ? barButtonClass : barIconButtonClass,
                className,
              )}
            />
          }
        >
          {icon}
          <span className={showLabel ? "max-lg:sr-only" : "sr-only"}>
            {label}
          </span>
        </PopoverTrigger>
      </BarTooltip>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-60 p-0"
        finalFocus={() => (openedByRequest() && returnFocus?.()) || true}
      >
        <OptionMenu
          label={label}
          placeholder={placeholder}
          options={options}
          onSelect={select}
        />
      </PopoverContent>
    </Popover>
  );
}
