import { format } from "date-fns";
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

type MilestoneDateFieldProps = {
  id: string;
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
};

export function MilestoneDateField({
  id,
  label,
  value,
  onChange,
}: MilestoneDateFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "w-full justify-start font-normal sm:w-48",
            !value && "text-muted-foreground",
          )}
        >
          <CalendarIcon aria-hidden="true" />
          {value ? format(value, "yyyy-MM-dd") : t("tasks:milestones.noDate")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-65 p-0">
        <DatePickerMenu
          label={label}
          placeholder={t("tasks:datePicker.datePlaceholder")}
          clearLabel={t("tasks:milestones.clearDate")}
          value={value}
          canClear={value !== null}
          onChange={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
