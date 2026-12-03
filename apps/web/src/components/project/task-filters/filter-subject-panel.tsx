import { FilterX } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { parseDateCondition } from "@/lib/task-filters/date-condition";
import { DateFilterEditor } from "./date-filter-editor";
import { subjectFilterEntries } from "./filter-entries";
import { FilterListbox } from "./filter-listbox";
import type { FilterSubject } from "./filter-subject";

type FilterSubjectPanelProps = {
  subject: FilterSubject;
  onApplied?: () => void;
  onBack?: () => void;
};

export function FilterSubjectPanel({
  subject,
  onBack,
  onApplied,
}: FilterSubjectPanelProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  return (
    <div className="-mx-1 -my-0.5">
      <FilterListbox
        placeholder={t("tasks:filterMenu.searchSubject", {
          name: subject.label,
        })}
        groups={subjectFilterEntries(subject, query, (count) =>
          t("tasks:toolbar.taskCount", { count }),
        )}
        query={query}
        onQueryChange={setQuery}
        emptyLabel={
          subject.options.length === 0
            ? subject.emptyLabel
            : t("tasks:filterMenu.noResults")
        }
        onEntrySelect={(entry) => entry.toggle?.()}
        onInputKeyDown={(event) => {
          if (
            onBack &&
            query === "" &&
            (event.key === "ArrowLeft" || event.key === "Backspace")
          ) {
            event.preventDefault();
            onBack();
          }
        }}
      />
      {subject.onDateApply && (
        <DateFilterEditor
          key={subject.selected.find((value) => parseDateCondition(value))}
          selected={subject.selected}
          onApply={(value) => {
            subject.onDateApply?.(value);
            onApplied?.();
          }}
        />
      )}
      {subject.selected.length > 0 && (
        <div className="border-t border-border/80 p-1">
          <button
            type="button"
            onClick={() => {
              subject.onClear();
              onApplied?.();
            }}
            className="flex h-7 w-full items-center justify-between gap-2 rounded-sm px-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground outline-none"
          >
            <span className="flex items-center gap-1.5">
              <FilterX className="size-3.5 shrink-0" />
              <span>{t("tasks:filterMenu.clearSubject")}</span>
            </span>
            <span className="text-[11px] text-muted-foreground/80">
              {t("tasks:filterMenu.showAll")}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
