import { Minus, Plus, Tag } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { barIconButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import {
  type BulkPopoverControlProps,
  useBulkPopoverState,
} from "./use-bulk-popover-state";

type BulkLabelsPopoverProps = BulkPopoverControlProps & {
  addOptions: OptionMenuItem[];
  removeOptions: OptionMenuItem[];
  onAdd: (labelId: string) => void;
  onRemove: (labelId: string) => void;
  returnFocus?: () => HTMLElement | null;
};

export function BulkLabelsPopover({
  addOptions,
  removeOptions,
  onAdd,
  onRemove,
  onDismiss,
  onOpenStateChange,
  returnFocus,
  disabled = false,
  forceClose = false,
}: BulkLabelsPopoverProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"add" | "remove">("add");
  const resetToAdd = useCallback(() => setMode("add"), []);

  const { open, onOpenChange, close, openedByRequest } = useBulkPopoverState({
    picker: "labels",
    disabled,
    forceClose,
    onOpen: resetToAdd,
    onDismiss,
    onOpenStateChange,
  });

  const label = t("tasks:properties.labels");

  const handleSelect = (labelId: string) => {
    close();
    if (mode === "add") {
      const option = addOptions.find((item) => item.value === labelId);
      if (option?.selected) {
        onRemove(labelId);
      } else {
        onAdd(labelId);
      }
    } else {
      onRemove(labelId);
    }
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <BarTooltip label={label} shortcutId="changeLabels" disabled={open}>
        <PopoverTrigger
          render={
            <button
              type="button"
              disabled={disabled}
              className={barIconButtonClass}
            />
          }
        >
          <Tag />
          <span className="sr-only">{label}</span>
        </PopoverTrigger>
      </BarTooltip>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-64 p-0"
        finalFocus={() => (openedByRequest() && returnFocus?.()) || true}
      >
        <div
          role="tablist"
          aria-label={label}
          className="grid grid-cols-2 gap-0.5 border-border/80 border-b bg-muted/30 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "add"}
            onClick={() => setMode("add")}
            className={cn(
              "inline-flex h-6 items-center justify-center gap-1 rounded-[5px] px-2 font-medium text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              mode === "add"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Plus className="size-3" />
            {t("tasks:bulk.labelModeAdd")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "remove"}
            onClick={() => setMode("remove")}
            className={cn(
              "inline-flex h-6 items-center justify-center gap-1 rounded-[5px] px-2 font-medium text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              mode === "remove"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Minus className="size-3" />
            {t("tasks:bulk.labelModeRemove")}
            {removeOptions.length > 0 && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {removeOptions.length}
              </span>
            )}
          </button>
        </div>
        {mode === "add" ? (
          <OptionMenu
            key="add"
            label={t("tasks:bulk.addLabel")}
            placeholder={t("tasks:bulk.labelPlaceholder")}
            options={addOptions}
            onSelect={handleSelect}
          />
        ) : (
          <OptionMenu
            key="remove"
            label={t("tasks:bulk.removeLabel")}
            placeholder={t("tasks:bulk.removeLabelPlaceholder")}
            options={removeOptions}
            status={
              removeOptions.length === 0
                ? t("tasks:bulk.noLabelsToRemove")
                : undefined
            }
            onSelect={handleSelect}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
