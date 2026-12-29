import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DescriptionField } from "@/components/editor/description-field";
import type { ProjectFormValues } from "@/components/settings/project-general/project-form-values";
import { FormField, FormItem } from "@/components/ui/form";

type ProjectDescriptionRowProps = {
  form: UseFormReturn<ProjectFormValues>;
  projectId: string | undefined;
  canEdit: boolean;
};

/** The project description, edited as rich text across the full card width. */
export function ProjectDescriptionRow({
  form,
  projectId,
  canEdit,
}: ProjectDescriptionRowProps) {
  const { t } = useTranslation();
  const labelId = useId();

  return (
    <FormField
      control={form.control}
      name="description"
      render={({ field }) => (
        <FormItem className="flex flex-col gap-2.5 space-y-0 px-4 py-3.5">
          <div id={labelId} className="font-medium text-sm">
            {t("settings:projectGeneral.descriptionLabel")}
          </div>
          <DescriptionField
            labelledBy={labelId}
            value={field.value ?? ""}
            projectId={projectId}
            disabled={!canEdit}
            placeholder={t("settings:projectGeneral.descriptionPlaceholder")}
            onChange={field.onChange}
          />
        </FormItem>
      )}
    />
  );
}
