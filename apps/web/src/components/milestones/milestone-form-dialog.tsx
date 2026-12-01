import { format } from "date-fns";
import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  type CheckpointDraft,
  checkpointDrafts,
  checkpointInputs,
  checkpointsChanged,
  isIncompleteDraft,
} from "@/components/milestones/checkpoint-drafts";
import {
  type BlockedByOption,
  blockedByOptions,
} from "@/components/milestones/blocked-by-options";
import { MilestoneBlockedByField } from "@/components/milestones/milestone-blocked-by-field";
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
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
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
  const blockedById = useId();
  const blockedByHintId = useId();
  const editing = milestone !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [invalidDates, setInvalidDates] = useState(false);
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
  const formKey = open ? (milestone?.id ?? "new") : null;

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
    setCheckpoints(checkpointDrafts(milestone?.checkpoints));
    setShowCheckpointErrors(false);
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

        const nextBlockedBy = blockedBy.map(({ value }) => value);
        const currentBlockedBy = milestone.blockedBy ?? [];
        if (
          nextBlockedBy.length !== currentBlockedBy.length ||
          nextBlockedBy.some((id) => !currentBlockedBy.includes(id))
        ) {
          patch.blockedBy = nextBlockedBy;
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
