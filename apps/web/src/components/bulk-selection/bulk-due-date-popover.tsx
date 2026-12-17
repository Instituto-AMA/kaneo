import { CalendarDays } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DatePickerMenu } from "@/components/common/date-picker/date-picker-menu";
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

type BulkDueDatePopoverProps = BulkPopoverControlProps & {
  onSelect: (date: Date | null) => void;
  returnFocus?: () => HTMLElement | null;
};

export function BulkDueDatePopover({
  onSelect,
  onDismiss,
  onOpenStateChange,
  returnFocus,
  disabled = false,
  forceClose = false,
}: BulkDueDatePopoverProps) {
  const { t } = useTranslation();
  const { open, onOpenChange, close, openedByRequest } = useBulkPopoverState({
    picker: "dueDate",
    disabled,
    forceClose,
    onDismiss,
    onOpenStateChange,
  });
  const label = t("tasks:dueDate.label");

  const select = (date: Date | null) => {
    close();
    onSelect(date);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <BarTooltip label={label} shortcutId="setDueDate" disabled={open}>
        <PopoverTrigger
          render={
            <button
              type="button"
              disabled={disabled}
              className={barIconButtonClass}
            />
          }
        >
          <CalendarDays />
          <span className="sr-only">{label}</span>
        </PopoverTrigger>
      </BarTooltip>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-65 p-0"
        finalFocus={() => (openedByRequest() && returnFocus?.()) || true}
      >
        <DatePickerMenu
          label={label}
          placeholder={t("tasks:datePicker.dueDatePlaceholder")}
          clearLabel={t("tasks:dueDate.clear")}
          value={null}
          onChange={select}
          canClear
        />
      </PopoverContent>
    </Popover>
  );
}
