import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import type { Matcher } from "react-day-picker";
import { MonthGrid } from "@/components/common/date-picker/month-grid";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  formatIsoDateMedium,
  isoToLocalDate,
  localDateToIso,
} from "./cycle-format";

type CycleDateFieldProps = {
  id: string;
  value: string;
  minIso?: string;
  maxIso?: string;
  highlightedRange?: { fromIso: string; toIso: string };
  onChange: (nextIso: string) => void;
};

export function CycleDateField({
  id,
  value,
  minIso,
  maxIso,
  onChange,
}: CycleDateFieldProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = isoToLocalDate(value);

  const disabled: Matcher[] = [];
  if (minIso) {
    disabled.push({ before: isoToLocalDate(minIso) });
  }
  if (maxIso) {
    disabled.push({ after: isoToLocalDate(maxIso) });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-start font-normal tabular-nums"
        >
          <CalendarIcon aria-hidden="true" className="text-muted-foreground" />
          <span className="truncate">{formatIsoDateMedium(value)}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-65 p-0 pt-1">
        <MonthGrid
          value={selectedDate}
          defaultMonth={selectedDate}
          disabled={disabled}
          onSelect={(date) => {
            onChange(localDateToIso(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
