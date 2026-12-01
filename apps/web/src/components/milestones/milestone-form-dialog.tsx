import { format } from "date-fns";
import { type FormEvent, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type CheckpointDraft,
  checkpointDrafts,
  checkpointInputs,
  checkpointsChanged,
  isIncompleteDraft,
} from "@/components/milestones/checkpoint-drafts";
import { MilestoneCheckpointsField } from "@/components/milestones/milestone-checkpoints-field";
import { MilestoneDateField } from "@/components/milestones/milestone-date-field";
import { errorMessage } from "@/components/project/error-message";
import { parseDate } from "@/components/timeline/parse-date";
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
import { Textarea } from "@/components/ui/textarea";
import useCreateMilestone from "@/hooks/mutations/milestone/use-create-milestone";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import { toast } from "@/lib/toast";
import type { Milestone } from "@/types/milestone";

type MilestoneFormDialogProps = {
  projectId: string;
  milestone?: Milestone | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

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
  const [checkpoints, setCheckpoints] = useState<CheckpointDraft[]>([]);
  const [showCheckpointErrors, setShowCheckpointErrors] = useState(false);

  const { mutateAsync: createMilestone, isPending: creating } =
    useCreateMilestone();
  const { mutateAsync: updateMilestone, isPending: updating } =
    useUpdateMilestone();
  const pending = creating || updating;

  useEffect(() => {
    if (!open) return;
    setName(milestone?.name ?? "");
    setDescription(milestone?.description ?? "");
    setStartDate(parseDate(milestone?.startDate));
    setTargetDate(parseDate(milestone?.targetDate));
    setInvalidDates(false);
    setCheckpoints(checkpointDrafts(milestone?.checkpoints));
    setShowCheckpointErrors(false);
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

    if (checkpoints.some(isIncompleteDraft)) {
      setShowCheckpointErrors(true);
      return;
    }
    const nextCheckpoints = checkpointInputs(checkpoints);

    const startDateIso = startDate ? startDate.toISOString() : null;
    const targetDateIso = targetDate ? targetDate.toISOString() : null;

    try {
      if (milestone) {
        const patch: {
          name?: string;
          description?: string | null;
          startDate?: string | null;
          targetDate?: string | null;
          checkpoints?: typeof nextCheckpoints;
        } = {};

        if (trimmedName !== milestone.name) patch.name = trimmedName;

        const nextDescription = description.trim();
        const currentDescription = milestone.description ?? "";
        if (nextDescription !== currentDescription) {
          patch.description = nextDescription || null;
        }

        const currentStart = parseDate(milestone.startDate);
        const startChanged =
          (startDate === null) !== (currentStart === null) ||
          (startDate !== null &&
            currentStart !== null &&
            format(startDate, "yyyy-MM-dd") !==
              format(currentStart, "yyyy-MM-dd"));
        if (startChanged) patch.startDate = startDateIso;

        const currentTarget = parseDate(milestone.targetDate);
        const targetChanged =
          (targetDate === null) !== (currentTarget === null) ||
          (targetDate !== null &&
            currentTarget !== null &&
            format(targetDate, "yyyy-MM-dd") !==
              format(currentTarget, "yyyy-MM-dd"));
        if (targetChanged) patch.targetDate = targetDateIso;

        if (checkpointsChanged(milestone.checkpoints, nextCheckpoints)) {
          patch.checkpoints = nextCheckpoints;
        }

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
          checkpoints: nextCheckpoints,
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
      <DialogPopup className="sm:max-w-140">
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
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={startDateId}>
                  {t("tasks:milestones.startDate")}
                </Label>
                <MilestoneDateField
                  id={startDateId}
                  label={t("tasks:milestones.startDate")}
                  value={startDate}
                  onChange={setStartDate}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={targetDateId}>
                  {t("tasks:milestones.targetDate")}
                </Label>
                <MilestoneDateField
                  id={targetDateId}
                  label={t("tasks:milestones.targetDate")}
                  value={targetDate}
                  onChange={setTargetDate}
                />
              </div>
            </div>
            {invalidDates ? (
              <p className="text-xs text-destructive">
                {t("tasks:milestones.invalidDates")}
              </p>
            ) : null}
            <MilestoneCheckpointsField
              value={checkpoints}
              onChange={setCheckpoints}
              showErrors={showCheckpointErrors}
            />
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
