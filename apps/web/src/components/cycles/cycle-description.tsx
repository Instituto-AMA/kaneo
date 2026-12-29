import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CollapsibleDescription } from "@/components/editor/collapsible-description";
import { DescriptionField } from "@/components/editor/description-field";
import { isDescriptionTooLong } from "@/components/editor/description-limits";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import useUpdateCycle from "@/hooks/mutations/cycle/use-update-cycle";
import { toast } from "@/lib/toast";
import type { CycleWithProgress } from "@/types/cycle";

type CycleDescriptionProps = {
  cycle: CycleWithProgress;
  canEdit: boolean;
};

const TEXT_ACTION =
  "rounded-sm text-[12px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/** The cycle's description under its title: rendered, folded, editable. */
export function CycleDescription({ cycle, canEdit }: CycleDescriptionProps) {
  const { t } = useTranslation();
  const { mutateAsync: updateCycle, isPending } = useUpdateCycle(
    cycle.projectId,
  );
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(cycle.description ?? "");

  useEffect(() => {
    setEditing(false);
    setDraft(cycle.description ?? "");
  }, [cycle.id, cycle.description]);

  const tooLong = isDescriptionTooLong(draft);

  const cancel = () => {
    setEditing(false);
    setDraft(cycle.description ?? "");
  };

  const save = async () => {
    if (tooLong || isPending) return;
    const next = draft.trim() || null;
    if (next === (cycle.description ?? null)) {
      setEditing(false);
      return;
    }
    try {
      await updateCycle({ id: cycle.id, description: next });
      setEditing(false);
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  if (editing) {
    return (
      <div className="flex max-w-[70ch] flex-col gap-2">
        <DescriptionField
          autoFocus
          ariaLabel={t("tasks:cycles.editDialog.descriptionLabel")}
          value={draft}
          projectId={cycle.projectId}
          invalid={tooLong}
          placeholder={t("tasks:cycles.descriptionPlaceholder")}
          onChange={setDraft}
          onSubmitShortcut={() => void save()}
          onCancelShortcut={cancel}
        />
        {tooLong ? (
          <p role="alert" className="text-destructive-foreground text-xs">
            {t("common:descriptionField.tooLong")}
          </p>
        ) : null}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            disabled={tooLong || isPending}
            onClick={() => void save()}
          >
            {t("common:actions.save")}
          </Button>
          <Button type="button" variant="ghost" size="xs" onClick={cancel}>
            {t("common:actions.cancel")}
          </Button>
        </div>
      </div>
    );
  }

  if (!cycle.description) {
    return canEdit ? (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`w-fit ${TEXT_ACTION}`}
      >
        {t("tasks:cycles.addDescription")}
      </button>
    ) : null;
  }

  return (
    <CollapsibleDescription
      content={cycle.description}
      className="max-w-[70ch]"
      proseClassName="[&_.kaneo-tiptap-content_.ProseMirror]:text-[13px] [&_.kaneo-tiptap-content_.ProseMirror]:leading-relaxed [&_.kaneo-tiptap-content_.ProseMirror]:text-muted-foreground"
      actions={
        canEdit ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={TEXT_ACTION}
          >
            {t("tasks:cycles.editDescription")}
          </button>
        ) : null
      }
    />
  );
}
