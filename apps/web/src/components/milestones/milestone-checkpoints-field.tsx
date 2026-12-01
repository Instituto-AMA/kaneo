import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type CheckpointDraft,
  isIncompleteDraft,
  newCheckpointDraft,
} from "./checkpoint-drafts";
import { MilestoneDateField } from "./milestone-date-field";

type MilestoneCheckpointsFieldProps = {
  value: CheckpointDraft[];
  onChange: (next: CheckpointDraft[]) => void;
  /** Show which rows still miss a name or a date. */
  showErrors: boolean;
};

/** Named dates inside the milestone, edited as rows of name and date. */
export function MilestoneCheckpointsField({
  value,
  onChange,
  showErrors,
}: MilestoneCheckpointsFieldProps) {
  const { t } = useTranslation();

  const update = (key: string, patch: Partial<CheckpointDraft>) =>
    onChange(
      value.map((draft) =>
        draft.key === key ? { ...draft, ...patch } : draft,
      ),
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">
        {t("tasks:milestones.checkpoints")}
      </legend>
      <p className="text-xs text-muted-foreground">
        {t("tasks:milestones.checkpointsHint")}
      </p>
      {value.map((draft, index) => {
        const invalid = showErrors && isIncompleteDraft(draft);
        return (
          <div key={draft.key} className="flex items-start gap-2">
            <Input
              value={draft.name}
              autoComplete="off"
              aria-label={t("tasks:milestones.checkpointName", {
                number: index + 1,
              })}
              aria-invalid={invalid && !draft.name.trim() ? true : undefined}
              placeholder={t("tasks:milestones.checkpointNamePlaceholder")}
              className="min-w-0 flex-1"
              onChange={(event) =>
                update(draft.key, { name: event.target.value })
              }
            />
            <div className="w-40 shrink-0">
              <MilestoneDateField
                id={`checkpoint-${draft.key}`}
                label={t("tasks:milestones.checkpointDate", {
                  number: index + 1,
                })}
                ariaLabel={t("tasks:milestones.checkpointDate", {
                  number: index + 1,
                })}
                value={draft.date}
                onChange={(date) => update(draft.key, { date })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("tasks:milestones.removeCheckpoint", {
                number: index + 1,
              })}
              onClick={() =>
                onChange(value.filter((other) => other.key !== draft.key))
              }
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        );
      })}
      {showErrors && value.some(isIncompleteDraft) ? (
        <p className="text-xs text-destructive">
          {t("tasks:milestones.checkpointIncomplete")}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => onChange([...value, newCheckpointDraft()])}
      >
        <Plus aria-hidden="true" />
        {t("tasks:milestones.addCheckpoint")}
      </Button>
    </fieldset>
  );
}
