import { format, isValid, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { DatePickerMenu } from "@/components/common/date-picker/date-picker-menu";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import useCreateMilestone from "@/hooks/mutations/milestone/use-create-milestone";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import type { Milestone } from "@/types/milestone";

type MilestoneFormDialogProps = {
  projectId: string;
  milestone?: Milestone | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type MilestoneDateFieldProps = {
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
};

function MilestoneDateField({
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
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "w-full justify-start font-normal sm:w-48",
            !value && "text-muted-foreground",
          )}
        >
          <CalendarIcon aria-hidden="true" />
          {value
            ? format(value, "yyyy-MM-dd")
            : t("tasks:milestones.noDate")}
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

function parseDateValue(value: string | null | undefined) {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

export function MilestoneFormDialog({
  projectId,
  milestone = null,
  open,
  onOpenChange,
}: MilestoneFormDialogProps) {
  const { t } = useTranslation();
  const nameId = useId();
  const descriptionId = useId();
  const startDateId = useId();
  const targetDateId = useId();
  const editing = milestone !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [invalidDates, setInvalidDates] = useState(false);

  const { mutateAsync: createMilestone, isPending: creating } =
    useCreateMilestone();
  const { mutateAsync: updateMilestone, isPending: updating } =
    useUpdateMilestone();
  const pending = creating || updating;

  useEffect(() => {
    if (!open) return;
    setName(milestone?.name ?? "");
    setDescription(milestone?.description ?? "");
    setStartDate(parseDateValue(milestone?.startDate));
    setTargetDate(parseDateValue(milestone?.targetDate));
    setInvalidDates(false);
  }, [open, milestone]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (startDate && targetDate && startDate > targetDate) {
      setInvalidDates(true);
      return;
    }
    setInvalidDates(false);

    const startDateIso = startDate ? startDate.toISOString() : null;
    const targetDateIso = targetDate ? targetDate.toISOString() : null;

    try {
      if (milestone) {
        const patch: {
          name?: string;
          description?: string | null;
          startDate?: string | null;
          targetDate?: string | null;
        } = {};

        if (trimmedName !== milestone.name) patch.name = trimmedName;

        const nextDescription = description.trim();
        const currentDescription = milestone.description ?? "";
        if (nextDescription !== currentDescription) {
          patch.description = nextDescription || null;
        }

        const currentStart = parseDateValue(milestone.startDate);
        const startChanged =
          (startDate === null) !== (currentStart === null) ||
          (startDate !== null &&
            currentStart !== null &&
            format(startDate, "yyyy-MM-dd") !==
              format(currentStart, "yyyy-MM-dd"));
        if (startChanged) patch.startDate = startDateIso;

        const currentTarget = parseDateValue(milestone.targetDate);
        const targetChanged =
          (targetDate === null) !== (currentTarget === null) ||
          (targetDate !== null &&
            currentTarget !== null &&
            format(targetDate, "yyyy-MM-dd") !==
              format(currentTarget, "yyyy-MM-dd"));
        if (targetChanged) patch.targetDate = targetDateIso;

        await updateMilestone({
          id: milestone.id,
          projectId,
          ...patch,
        });
        toast.success(t("tasks:milestones.updated"));
      } else {
        await createMilestone({
          projectId,
          name: trimmedName,
          description: description.trim() || null,
          startDate: startDateIso,
          targetDate: targetDateIso,
        });
        toast.success(t("tasks:milestones.created"));
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.saveError")));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-120">
        <form className="contents" noValidate onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("tasks:milestones.edit")
                : t("tasks:milestones.create")}
            </DialogTitle>
            <DialogDescription>
              {t("tasks:milestones.emptyDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor={nameId}>{t("tasks:milestones.name")}</Label>
              <Input
                id={nameId}
                value={name}
                autoComplete="off"
                placeholder={t("tasks:milestones.namePlaceholder")}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={descriptionId}>
                {t("tasks:milestones.description")}
              </Label>
              <Textarea
                id={descriptionId}
                value={description}
                placeholder={t("tasks:milestones.descriptionPlaceholder")}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label id={startDateId}>
                {t("tasks:milestones.startDate")}
              </Label>
              <MilestoneDateField
                label={t("tasks:milestones.startDate")}
                value={startDate}
                onChange={setStartDate}
              />
            </div>
            <div className="space-y-2">
              <Label id={targetDateId}>
                {t("tasks:milestones.targetDate")}
              </Label>
              <MilestoneDateField
                label={t("tasks:milestones.targetDate")}
                value={targetDate}
                onChange={setTargetDate}
              />
            </div>
            {invalidDates ? (
              <p className="text-xs text-destructive">
                {t("tasks:milestones.invalidDates")}
              </p>
            ) : null}
          </DialogPanel>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("tasks:milestones.cancel")}
            </Button>
            <Button type="submit" disabled={!name.trim() || pending}>
              {editing
                ? t("tasks:milestones.save")
                : t("tasks:milestones.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
