import { CalendarIcon, X } from "lucide-react";
import { useState } from "react";
import type { Matcher } from "react-day-picker";
import { MonthGrid } from "@/components/common/date-picker/month-grid";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import {
  formatIsoDateMedium,
  isoToLocalDate,
  localDateToIso,
} from "./cycle-format";

type CycleDateFieldProps = {
  id?: string;
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  minIso?: string;
  maxIso?: string;
  size?: "default" | "sm" | "xs";
  clearable?: boolean;
  className?: string;
  onChange: (nextIso: string) => void;
};

export function CycleDateField({
  id,
  value,
  placeholder,
  ariaLabel,
  minIso,
  maxIso,
  size = "default",
  clearable = false,
  className,
  onChange,
}: CycleDateFieldProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = value ? isoToLocalDate(value) : null;

  const disabled: Matcher[] = [];
  if (minIso) {
    disabled.push({ before: isoToLocalDate(minIso) });
  }
  if (maxIso) {
    disabled.push({ after: isoToLocalDate(maxIso) });
  }

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            size={size}
            aria-label={ariaLabel}
            className={cn(
              "w-full justify-start font-normal tabular-nums",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarIcon
              aria-hidden="true"
              className="text-muted-foreground"
            />
            <span className="truncate">
              {value ? formatIsoDateMedium(value) : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-65 p-0 pt-1">
          <MonthGrid
            value={selectedDate}
            defaultMonth={selectedDate ?? undefined}
            disabled={disabled}
            onSelect={(date) => {
              onChange(localDateToIso(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clearable && value ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={ariaLabel}
          onClick={() => onChange("")}
        >
          <X />
        </Button>
      ) : null}
    </div>
  );
}
