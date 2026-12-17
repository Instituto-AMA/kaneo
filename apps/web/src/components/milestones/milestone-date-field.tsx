import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DatePickerMenu } from "@/components/common/date-picker/date-picker-menu";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";

type DateBounds = { before?: Date; after?: Date };

type MilestoneDateFieldProps = {
  id: string;
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  /** Names the button when no visible <Label> points at it. */
  ariaLabel?: string;
  bounds?: DateBounds;
  formatLimit?: (date: string) => string;
  invalid?: boolean;
};

export function MilestoneDateField({
  id,
  label,
  value,
  onChange,
  ariaLabel,
  bounds,
  formatLimit,
  invalid = false,
}: MilestoneDateFieldProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const display = value
    ? formatDateMedium(value, i18n?.language)
    : t("tasks:milestones.noDate");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          aria-label={ariaLabel ? `${ariaLabel}: ${display}` : undefined}
          aria-invalid={invalid || undefined}
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "w-full justify-start font-normal",
            !value && "text-muted-foreground",
            invalid && "border-destructive/64 text-destructive-foreground",
          )}
        >
          <CalendarIcon aria-hidden="true" />
          <span className="truncate">{display}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-65 p-0">
        <DatePickerMenu
          label={label}
          placeholder={t("tasks:datePicker.datePlaceholder")}
          clearLabel={t("tasks:milestones.clearDate")}
          value={value}
          canClear={value !== null}
          bounds={bounds}
          formatLimit={formatLimit}
          onChange={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
