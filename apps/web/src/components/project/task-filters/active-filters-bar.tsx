import { FilterX, Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ActiveFilterChip } from "./active-filter-chip";
import { AddFilterButton } from "./add-filter-button";
import type { FilterSubject } from "./filter-subject";

type ActiveFiltersBarProps = {
  subjects: FilterSubject[];
  onClear: () => void;
  searchQuery?: string;
  onClearSearch?: () => void;
  customFieldValues?: {
    hasData: boolean;
    isLoading: boolean;
    isError: boolean;
    retry: () => unknown;
  };
};

export function ActiveFiltersBar({
  subjects,
  onClear,
  searchQuery,
  onClearSearch,
  customFieldValues,
}: ActiveFiltersBarProps) {
  const { t } = useTranslation();
  const active = subjects.filter((subject) => subject.selected.length > 0);
  const trimmedSearch = searchQuery?.trim() ?? "";
  if (active.length === 0 && !trimmedSearch) return null;

  return (
    <section
      aria-label={t("tasks:filterBar.label")}
      className="flex shrink-0 items-start gap-2 border-border/80 border-b px-2 py-2 sm:px-3"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {trimmedSearch && (
          <div className="inline-flex h-7 max-w-full origin-left items-stretch overflow-hidden rounded-md border border-border bg-background text-xs shadow-xs/5 *:border-border *:not-last:border-r dark:bg-input/32">
            <span className="flex shrink-0 items-center gap-1.5 px-2 text-muted-foreground">
              <Search className="size-3.5" />
              {t("tasks:filterBar.searchChip")}
            </span>
            <span className="flex max-w-44 items-center truncate px-2 font-medium text-foreground">
              “{trimmedSearch}”
            </span>
            {onClearSearch && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label={t("tasks:filterBar.removeSearch")}
                className="inline-flex w-7 shrink-0 items-center justify-center text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}
        {active.map((subject) => (
          <ActiveFilterChip key={subject.id} subject={subject} />
        ))}
        <AddFilterButton subjects={subjects} onClearAll={onClear} />
        {customFieldValues?.isLoading && (
          <p role="status" className="w-full text-sm text-muted-foreground">
            {t("tasks:filterBar.customFieldsLoading")}
          </p>
        )}
        {customFieldValues?.isError && (
          <p role="alert" className="w-full text-sm text-destructive">
            {customFieldValues.hasData
              ? t("tasks:filterBar.customFieldsRefreshError")
              : t("tasks:filterBar.customFieldsUnavailable")}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => void customFieldValues.retry()}
            >
              {t("common:error.tryAgain")}
            </button>
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        size="xs"
        onClick={onClear}
        aria-label={t("common:actions.clearAll")}
        className="h-7 shrink-0 gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <FilterX className="size-3.5" />
        <span>{t("common:actions.clearAll")}</span>
      </Button>
    </section>
  );
}
