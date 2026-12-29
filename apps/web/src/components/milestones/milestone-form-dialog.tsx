import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { DescriptionField } from "@/components/editor/description-field";
import { isDescriptionTooLong } from "@/components/editor/description-limits";
import {
  type BlockedByOption,
  blockedByOptions,
} from "@/components/milestones/blocked-by-options";
import {
  type CheckpointDraft,
  checkpointDrafts,
  checkpointInputs,
  checkpointsChanged,
  isIncompleteDraft,
} from "@/components/milestones/checkpoint-drafts";
import { MilestoneBlockedByField } from "@/components/milestones/milestone-blocked-by-field";
import { MilestoneCheckpointsField } from "@/components/milestones/milestone-checkpoints-field";
import { MilestoneDateField } from "@/components/milestones/milestone-date-field";
import { errorMessage } from "@/components/project/error-message";
import { parseDate } from "@/components/timeline/parse-date";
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
import useCreateMilestone from "@/hooks/mutations/milestone/use-create-milestone";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { calendarDayKey, toCalendarIso } from "@/lib/calendar-date";
import { toast } from "@/lib/toast";
import type { Milestone } from "@/types/milestone";

const MAX_MILESTONE_NAME_LENGTH = 200;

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
  const blockedById = useId();
  const blockedByHintId = useId();
  const editing = milestone !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [invalidDates, setInvalidDates] = useState(false);
  const [showNameError, setShowNameError] = useState(false);
  const [checkpoints, setCheckpoints] = useState<CheckpointDraft[]>([]);
  const [showCheckpointErrors, setShowCheckpointErrors] = useState(false);
  const [blockedBy, setBlockedBy] = useState<BlockedByOption[]>([]);
  const { data: projectMilestones } = useGetMilestones(projectId);
  const options = useMemo(
    () => blockedByOptions(projectMilestones ?? [], milestone?.id ?? null),
    [projectMilestones, milestone?.id],
  );

  const { mutateAsync: createMilestone, isPending: creating } =
    useCreateMilestone();
  const { mutateAsync: updateMilestone, isPending: updating } =
    useUpdateMilestone();
  const pending = creating || updating;

  // Fill the form once per opening. The milestone list is live, so its
  // objects change while the dialog is open; refilling on every change would
  // wipe what the user is typing.
  const filledFor = useRef<string | null>(null);
  const blockersFilledFor = useRef<string | null>(null);
  const formKey = open ? `${projectId}:${milestone?.id ?? "new"}` : null;

  useEffect(() => {
    if (formKey === null) {
      filledFor.current = null;
      blockersFilledFor.current = null;
      return;
    }
    if (filledFor.current === formKey) return;
    filledFor.current = formKey;
    setName(milestone?.name ?? "");
    setDescription(milestone?.description ?? "");
    setStartDate(parseDate(milestone?.startDate));
    setTargetDate(parseDate(milestone?.targetDate));
    setInvalidDates(false);
    setShowNameError(false);
    setCheckpoints(checkpointDrafts(milestone?.checkpoints));
    setShowCheckpointErrors(false);
    setBlockedBy([]);
  }, [formKey, milestone]);

  // The blockers are shown by name, from the project list, which may arrive
  // after the dialog opens: fill them in once it is there.
  useEffect(() => {
    if (formKey === null || !projectMilestones) return;
    if (blockersFilledFor.current === formKey) return;
    blockersFilledFor.current = formKey;
    const ids = new Set(milestone?.blockedBy ?? []);
    setBlockedBy(
      projectMilestones
        .filter((other) => ids.has(other.id))
        .map((other) => ({ value: other.id, label: other.name })),
    );
  }, [formKey, milestone, projectMilestones]);

  const descriptionTooLong = isDescriptionTooLong(description);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setShowNameError(true);
      return;
    }

    if (
      startDate &&
      targetDate &&
      calendarDayKey(startDate) > calendarDayKey(targetDate)
    ) {
      setInvalidDates(true);
      return;
    }
    setInvalidDates(false);

    if (descriptionTooLong) return;

    if (checkpoints.some(isIncompleteDraft)) {
      setShowCheckpointErrors(true);
      return;
    }
    const nextCheckpoints = checkpointInputs(checkpoints);

    const startDateIso = startDate ? toCalendarIso(startDate) : null;
    const targetDateIso = targetDate ? toCalendarIso(targetDate) : null;

    try {
      if (milestone) {
        const patch: {
          name?: string;
          description?: string | null;
          startDate?: string | null;
          targetDate?: string | null;
          checkpoints?: typeof nextCheckpoints;
          blockedBy?: string[];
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
            calendarDayKey(startDate) !== calendarDayKey(currentStart));
        if (startChanged) patch.startDate = startDateIso;

        const currentTarget = parseDate(milestone.targetDate);
        const targetChanged =
          (targetDate === null) !== (currentTarget === null) ||
          (targetDate !== null &&
            currentTarget !== null &&
            calendarDayKey(targetDate) !== calendarDayKey(currentTarget));
        if (targetChanged) patch.targetDate = targetDateIso;

        if (checkpointsChanged(milestone.checkpoints, nextCheckpoints)) {
          patch.checkpoints = nextCheckpoints;
        }

        const nextBlockedBy = blockedBy.map(({ value }) => value);
        const currentBlockedBy = milestone.blockedBy ?? [];
        if (
          nextBlockedBy.length !== currentBlockedBy.length ||
          nextBlockedBy.some((id) => !currentBlockedBy.includes(id))
        ) {
          patch.blockedBy = nextBlockedBy;
        }

        if (Object.keys(patch).length > 0) {
          await updateMilestone({
            id: milestone.id,
            projectId,
            ...patch,
          });
          toast.success(t("tasks:milestones.updated"));
        }
      } else {
        await createMilestone({
          projectId,
          name: trimmedName,
          description: description.trim() || null,
          startDate: startDateIso,
          targetDate: targetDateIso,
          checkpoints: nextCheckpoints,
          blockedBy: blockedBy.map(({ value }) => value),
        });
        toast.success(t("tasks:milestones.created"));
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.saveError")));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogPopup className="sm:max-w-140">
        <form className="contents" noValidate onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("tasks:milestones.edit")
                : t("tasks:milestones.create")}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? t("tasks:milestones.editDescription")
                : t("tasks:milestones.emptyDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor={nameId}>{t("tasks:milestones.name")}</Label>
              <Input
                id={nameId}
                value={name}
                maxLength={MAX_MILESTONE_NAME_LENGTH}
                autoComplete="off"
                aria-invalid={showNameError && !name.trim() ? true : undefined}
                placeholder={t("tasks:milestones.namePlaceholder")}
                onChange={(event) => {
                  setName(event.target.value);
                  if (showNameError) setShowNameError(false);
                }}
              />
              {showNameError && !name.trim() ? (
                <p role="alert" className="text-xs text-destructive-foreground">
                  {t("tasks:milestones.nameRequired")}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label id={descriptionId}>
                {t("tasks:milestones.description")}
              </Label>
              <DescriptionField
                labelledBy={descriptionId}
                value={description}
                projectId={projectId}
                invalid={descriptionTooLong}
                placeholder={t("tasks:milestones.descriptionPlaceholder")}
                onChange={setDescription}
              />
              {descriptionTooLong ? (
                <p role="alert" className="text-xs text-destructive-foreground">
                  {t("common:descriptionField.tooLong")}
                </p>
              ) : null}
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
                  bounds={targetDate ? { after: targetDate } : undefined}
                  formatLimit={(date) => t("tasks:milestones.due", { date })}
                  invalid={invalidDates}
                  onChange={(date) => {
                    setStartDate(date);
                    setInvalidDates(false);
                  }}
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
                  bounds={startDate ? { before: startDate } : undefined}
                  formatLimit={(date) =>
                    t("tasks:datePicker.startsOn", { date })
                  }
                  invalid={invalidDates}
                  onChange={(date) => {
                    setTargetDate(date);
                    setInvalidDates(false);
                  }}
                />
              </div>
            </div>
            {invalidDates ? (
              <p role="alert" className="text-xs text-destructive-foreground">
                {t("tasks:milestones.invalidDates")}
              </p>
            ) : null}
            {options.length > 0 || blockedBy.length > 0 ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor={blockedById}>
                  {t("tasks:milestones.blockedBy")}
                </Label>
                <MilestoneBlockedByField
                  id={blockedById}
                  options={options}
                  value={blockedBy}
                  onValueChange={setBlockedBy}
                  describedBy={blockedByHintId}
                />
                <p
                  id={blockedByHintId}
                  className="text-xs text-muted-foreground"
                >
                  {t("tasks:milestones.blockedByHint")}
                </p>
              </div>
            ) : null}
            <MilestoneCheckpointsField
              value={checkpoints}
              onChange={setCheckpoints}
              showErrors={showCheckpointErrors}
            />
          </DialogPanel>
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={pending} />
              }
            >
              {t("tasks:milestones.cancel")}
            </DialogClose>
            <Button
              type="submit"
              disabled={!name.trim() || pending}
              aria-busy={pending}
            >
              {pending
                ? t("common:actions.saving")
                : editing
                  ? t("tasks:milestones.save")
                  : t("tasks:milestones.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
