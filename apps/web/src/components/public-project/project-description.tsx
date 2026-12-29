import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CollapsibleDescription } from "@/components/editor/collapsible-description";
import { getPublicProjectDescription } from "@/fetchers/task/get-description-pages";

export function PublicProjectDescription({
  project,
}: {
  project: {
    id: string;
    description: string | null;
    descriptionDeferred?: boolean;
  };
}) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ["public-project-description", project.id],
    queryFn: ({ signal }) => getPublicProjectDescription(project.id, signal),
    enabled: !!project.descriptionDeferred,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  if (project.descriptionDeferred && query.isLoading)
    return (
      <p role="status" className="text-xs text-muted-foreground">
        {t("tasks:descriptionLoading")}
      </p>
    );
  if (project.descriptionDeferred && query.isError)
    return (
      <p role="alert" className="text-xs text-muted-foreground">
        {t("tasks:descriptionLoadError")}{" "}
        <button
          type="button"
          className="underline"
          onClick={() => void query.refetch()}
        >
          {t("tasks:descriptionRetry")}
        </button>
      </p>
    );
  const text = project.descriptionDeferred ? query.data : project.description;
  return text ? (
    <CollapsibleDescription
      content={text}
      className="max-w-[70ch]"
      proseClassName="[&_.kaneo-tiptap-content_.ProseMirror]:text-xs [&_.kaneo-tiptap-content_.ProseMirror]:leading-relaxed [&_.kaneo-tiptap-content_.ProseMirror]:text-muted-foreground"
    />
  ) : null;
}
