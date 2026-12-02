import { CalendarOff, RotateCcw } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { Textarea } from "@/components/ui/textarea";
import useUpdateCycle from "@/hooks/mutations/cycle/use-update-cycle";
import { toast } from "@/lib/toast";
import type { CycleWithProgress } from "@/types/cycle";
import {
  diffIsoDays,
  exclusiveEndsOnToInclusive,
  inclusiveEndToExclusiveEndsOn,
} from "./cycle-format";

type CycleEditDialogProps = {
  cycle: CycleWithProgress;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CycleEditDialog({
  cycle,
  open,
  onOpenChange,
}: CycleEditDialogProps) {
  const { t } = useTranslation();
  const { mutateAsync: updateCycle, isPending } = useUpdateCycle(
    cycle.projectId,
  );

  const defaultTitle = t("tasks:cycles.numberedTitle", {
    number: cycle.number,
  });

  const initialInclusiveEnd = exclusiveEndsOnToInclusive(cycle.endsOn);

  const [name, setName] = useState(cycle.name ?? "");
  const [description, setDescription] = useState(cycle.description ?? "");
  const [startsOn, setStartsOn] = useState(cycle.startsOn);
  const [inclusiveEnd, setInclusiveEnd] = useState(initialInclusiveEnd);
  const [isOff, setIsOff] = useState(cycle.isOff);

  useEffect(() => {
    if (!open) return;
    setName(cycle.name ?? "");
    setDescription(cycle.description ?? "");
    setStartsOn(cycle.startsOn);
    setInclusiveEnd(exclusiveEndsOnToInclusive(cycle.endsOn));
    setIsOff(cycle.isOff);
  }, [
    open,
    cycle.id,
    cycle.name,
    cycle.description,
    cycle.startsOn,
    cycle.endsOn,
    cycle.isOff,
  ]);

  const exclusiveEnd = inclusiveEnd
    ? inclusiveEndToExclusiveEndsOn(inclusiveEnd)
    : "";
  const durationDays =
    startsOn && exclusiveEnd ? diffIsoDays(startsOn, exclusiveEnd) : 0;
  const datesValid =
    Boolean(startsOn && inclusiveEnd) &&
    durationDays >= 1 &&
    durationDays <= 366;

  const datesChanged =
    startsOn !== cycle.startsOn || exclusiveEnd !== cycle.endsOn;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!datesValid) return;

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
      <DialogPopup className="sm:max-w-md">
        <form onSubmit={(event) => void handleSubmit(event)}>
          <DialogHeader>
            <DialogTitle>{t("tasks:cycles.editDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("tasks:cycles.editDialog.subtitle")}
            </DialogDescription>
          </DialogHeader>

          <DialogPanel className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cycle-edit-name">
                {t("tasks:cycles.nameLabel")}
              </Label>
              <Input
                id="cycle-edit-name"
                value={name}
                placeholder={
                  isOff
                    ? t("tasks:cycles.editDialog.offNamePlaceholder")
                    : defaultTitle
                }
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cycle-edit-desc">
                {t("tasks:cycles.editDialog.descriptionLabel")}
              </Label>
              <Textarea
                id="cycle-edit-desc"
                rows={2}
                value={description}
                placeholder={t("tasks:cycles.descriptionPlaceholder")}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground text-sm">
                  {t("tasks:cycles.editDialog.datesHeading")}
                </span>
                {datesValid && (
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {t("tasks:cycles.editDialog.durationDays", {
                      count: durationDays,
                    })}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="cycle-edit-start"
                    className="text-muted-foreground text-xs"
                  >
                    {t("tasks:cycles.editDialog.startDate")}
                  </Label>
                  <Input
                    id="cycle-edit-start"
                    type="date"
                    value={startsOn}
                    onChange={(event) => setStartsOn(event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="cycle-edit-end"
                    className="text-muted-foreground text-xs"
                  >
                    {t("tasks:cycles.editDialog.endDate")}
                  </Label>
                  <Input
                    id="cycle-edit-end"
                    type="date"
                    min={startsOn}
                    value={inclusiveEnd}
                    onChange={(event) => setInclusiveEnd(event.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs">
                  {t("tasks:cycles.editDialog.cascadeHint")}
                </p>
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

            <div className="flex items-start justify-between gap-3 border-border/70 border-t pt-3.5">
              <div className="flex min-w-0 flex-col gap-0.5">
                <Label
                  htmlFor="cycle-edit-off"
                  className="inline-flex items-center gap-1.5 font-medium text-foreground text-sm"
                >
                  <CalendarOff className="size-3.5 text-muted-foreground" />
                  {t("tasks:cycles.editDialog.offLabel")}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {t("tasks:cycles.editDialog.offDescription")}
                </p>
              </div>
              <Switch
                id="cycle-edit-off"
                checked={isOff}
                onCheckedChange={(checked) => setIsOff(Boolean(checked))}
              />
            </div>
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
