import { ArrowRight, RotateCcw } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DescriptionField } from "@/components/editor/description-field";
import { isDescriptionTooLong } from "@/components/editor/description-limits";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import useUpdateCycle from "@/hooks/mutations/cycle/use-update-cycle";
import { toast } from "@/lib/toast";
import type { CycleWithProgress } from "@/types/cycle";
import { CycleDateField } from "./cycle-date-field";
import {
  addIsoDays,
  diffIsoDays,
  exclusiveEndsOnToInclusive,
  formatIsoDateShort,
  inclusiveEndToExclusiveEndsOn,
} from "./cycle-format";

type CycleEditDialogProps = {
  cycle: CycleWithProgress;
  minStartsOn?: string;
  hasFollowingCycles?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CycleEditDialog({
  cycle,
  minStartsOn,
  hasFollowingCycles = false,
  open,
  onOpenChange,
}: CycleEditDialogProps) {
  const { t } = useTranslation();
  const nameId = useId();
  const descId = useId();
  const startId = useId();
  const endId = useId();
  const offId = useId();

  const { mutateAsync: updateCycle, isPending } = useUpdateCycle(
    cycle.projectId,
  );

  const defaultTitle = t("tasks:cycles.numberedTitle", {
    number: cycle.number,
  });

  const [name, setName] = useState(cycle.name ?? "");
  const [description, setDescription] = useState(cycle.description ?? "");
  const [startsOn, setStartsOn] = useState(cycle.startsOn);
  const [inclusiveEnd, setInclusiveEnd] = useState(() =>
    exclusiveEndsOnToInclusive(cycle.endsOn),
  );
  const [isOff, setIsOff] = useState(cycle.isOff);

  // Fill once per dialog open so live background updates don't clobber edits.
  const filledFor = useRef<string | null>(null);
  const formKey = open ? cycle.id : null;

  useEffect(() => {
    if (formKey === null) {
      filledFor.current = null;
      return;
    }
    if (filledFor.current === formKey) return;
    filledFor.current = formKey;
    setName(cycle.name ?? "");
    setDescription(cycle.description ?? "");
    setStartsOn(cycle.startsOn);
    setInclusiveEnd(exclusiveEndsOnToInclusive(cycle.endsOn));
    setIsOff(cycle.isOff);
  }, [formKey, cycle]);

  const exclusiveEnd = inclusiveEnd
    ? inclusiveEndToExclusiveEndsOn(inclusiveEnd)
    : "";
  const durationDays =
    startsOn && exclusiveEnd ? diffIsoDays(startsOn, exclusiveEnd) : 0;
  const datesValid =
    Boolean(startsOn && inclusiveEnd) &&
    durationDays >= 1 &&
    durationDays <= 366 &&
    (!minStartsOn || startsOn >= minStartsOn);

  const datesChanged =
    startsOn !== cycle.startsOn || exclusiveEnd !== cycle.endsOn;

  const handleStartChange = (nextStart: string) => {
    setStartsOn(nextStart);
    if (nextStart > inclusiveEnd) {
      const prevSpan = Math.max(1, diffIsoDays(startsOn, exclusiveEnd));
      setInclusiveEnd(addIsoDays(nextStart, prevSpan - 1));
    }
  };

  const descriptionTooLong = isDescriptionTooLong(description);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!datesValid || descriptionTooLong || isPending) return;

    try {
      await updateCycle({
        id: cycle.id,
        name: name.trim() || null,
        description: description.trim() || null,
        ...(datesChanged ? { startsOn, endsOn: exclusiveEnd } : {}),
        ...(isOff !== cycle.isOff ? { isOff } : {}),
      });
      toast.success(t("tasks:cycles.editSaved"));
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  const handleResetDates = async () => {
    if (isPending) return;
    try {
      await updateCycle({
        id: cycle.id,
        resetDates: true,
      });
      toast.success(t("tasks:cycles.datesReset"));
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-120">
        <form
          className="contents"
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
        >
          <DialogHeader>
            <DialogTitle>{t("tasks:cycles.editDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("tasks:cycles.editDialog.subtitle")}
            </DialogDescription>
          </DialogHeader>

          <DialogPanel className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>{t("tasks:cycles.nameLabel")}</Label>
              <Input
                id={nameId}
                value={name}
                autoComplete="off"
                placeholder={
                  isOff
                    ? t("tasks:cycles.editDialog.offNamePlaceholder")
                    : defaultTitle
                }
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label id={descId}>
                {t("tasks:cycles.editDialog.descriptionLabel")}
              </Label>
              <DescriptionField
                labelledBy={descId}
                value={description}
                projectId={cycle.projectId}
                invalid={descriptionTooLong}
                placeholder={t("tasks:cycles.descriptionPlaceholder")}
                onChange={setDescription}
              />
              {descriptionTooLong ? (
                <p role="alert" className="text-destructive-foreground text-xs">
                  {t("common:descriptionField.tooLong")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground text-sm">
                  {t("tasks:cycles.editDialog.datesHeading")}
                </span>
                {datesValid && (
                  <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-[11px] text-muted-foreground tabular-nums">
                    {t("tasks:cycles.editDialog.durationDays", {
                      count: durationDays,
                    })}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor={startId}
                    className="text-muted-foreground text-xs"
                  >
                    {t("tasks:cycles.editDialog.startDate")}
                  </Label>
                  <CycleDateField
                    id={startId}
                    value={startsOn}
                    minIso={minStartsOn}
                    maxIso={addIsoDays(startsOn, 365)}
                    onChange={handleStartChange}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor={endId}
                    className="text-muted-foreground text-xs"
                  >
                    {t("tasks:cycles.editDialog.endDate")}
                  </Label>
                  <CycleDateField
                    id={endId}
                    value={inclusiveEnd}
                    minIso={startsOn}
                    maxIso={addIsoDays(startsOn, 365)}
                    onChange={setInclusiveEnd}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                {datesChanged && hasFollowingCycles && datesValid ? (
                  <p className="inline-flex items-center gap-1.5 text-foreground/85 text-xs">
                    <ArrowRight className="size-3 text-muted-foreground" />
                    {t("tasks:cycles.editDialog.nextStartsPreview", {
                      date: formatIsoDateShort(exclusiveEnd),
                    })}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    {t("tasks:cycles.editDialog.cascadeHint")}
                  </p>
                )}

                {cycle.isManual && !datesChanged && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={isPending}
                    onClick={() => void handleResetDates()}
                  >
                    <RotateCcw />
                    {t("tasks:cycles.editDialog.resetDates")}
                  </Button>
                )}
              </div>
            </div>

            <label
              htmlFor={offId}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border/80 bg-muted/25 p-3.5 transition-colors hover:bg-muted/45 has-data-checked:border-foreground/20 has-data-checked:bg-muted/55"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium text-foreground text-sm">
                  {t("tasks:cycles.editDialog.offLabel")}
                </span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  {t("tasks:cycles.editDialog.offDescription")}
                </span>
              </div>
              <Switch
                id={offId}
                checked={isOff}
                onCheckedChange={(checked) => setIsOff(Boolean(checked))}
              />
            </label>
          </DialogPanel>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("common:actions.cancel")}
            </DialogClose>
            <Button type="submit" disabled={!datesValid || isPending}>
              {t("tasks:milestones.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
