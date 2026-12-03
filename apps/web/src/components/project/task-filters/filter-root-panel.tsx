import { FilterX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { type FilterEntry, rootFilterEntries } from "./filter-entries";
import { FilterListbox } from "./filter-listbox";
import type { FilterSubject } from "./filter-subject";
import { FilterSubjectPanel } from "./filter-subject-panel";

const HOVER_DELAY_MS = 120;

export function FilterRootPanel({
  subjects,
  onApplied,
  onClearAll,
  hasActiveFilters,
}: {
  subjects: FilterSubject[];
  onApplied?: () => void;
  onClearAll?: () => void;
  hasActiveFilters?: boolean;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [nested, setNested] = useState<{
    subjectId: string;
    anchor: HTMLElement;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const nestedSubject = subjects.find(
    (subject) => subject.id === nested?.subjectId,
  );
  const showClearAll =
    Boolean(onClearAll) &&
    (hasActiveFilters ??
      subjects.some((subject) => subject.selected.length > 0));

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  const openNested = (entry: FilterEntry, anchor: HTMLElement) => {
    window.clearTimeout(hoverTimer.current);
    setNested(
      entry.opensSubject ? { subjectId: entry.opensSubject, anchor } : null,
    );
  };

  const closeNested = () => {
    setNested(null);
    inputRef.current?.focus();
  };

  return (
    <div className="-mx-1 -my-0.5">
      <FilterListbox
        placeholder={t("tasks:filterMenu.addFilter")}
        groups={rootFilterEntries(
          subjects,
          query,
          t("tasks:common.customFields"),
        )}
        query={query}
        onQueryChange={(next) => {
          setQuery(next);
          setNested(null);
        }}
        emptyLabel={t("tasks:filterMenu.noResults")}
        activeValue={nested ? `subject:${nested.subjectId}` : null}
        inputRef={inputRef}
        onEntrySelect={(entry, element) => {
          if (entry.opensSubject) {
            openNested(entry, element);
          } else {
            entry.toggle?.();
          }
        }}
        onEntryHover={(entry, element) => {
          window.clearTimeout(hoverTimer.current);
          hoverTimer.current = window.setTimeout(
            () => openNested(entry, element),
            HOVER_DELAY_MS,
          );
        }}
        onInputKeyDown={(event, highlighted) => {
          if (event.key === "ArrowRight" && highlighted?.entry.opensSubject) {
            event.preventDefault();
            openNested(highlighted.entry, highlighted.element);
          }
        }}
      />
      {showClearAll && (
        <div className="border-t border-border/80 p-1">
          <button
            type="button"
            onClick={() => {
              window.clearTimeout(hoverTimer.current);
              setNested(null);
              onClearAll?.();
              onApplied?.();
            }}
            className="flex h-7.5 w-full items-center gap-2 rounded-sm px-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground outline-none"
          >
            <FilterX className="size-3.5 shrink-0" />
            <span className="truncate">
              {t("tasks:filterMenu.showAllNoFilters")}
            </span>
          </button>
        </div>
      )}
      <Popover
        open={!!nestedSubject}
        onOpenChange={(open) => {
          if (!open) closeNested();
        }}
      >
        <PopoverContent
          anchor={nested?.anchor}
          side="left"
          align="start"
          sideOffset={6}
          alignOffset={-5}
          finalFocus={inputRef}
          positionerClassName="transition-none"
          className={nestedSubject?.onDateApply ? "w-80" : "w-64"}
        >
          {nestedSubject && (
            <FilterSubjectPanel
              key={nestedSubject.id}
              subject={nestedSubject}
              onBack={closeNested}
              onApplied={() => {
                window.clearTimeout(hoverTimer.current);
                setNested(null);
                onApplied?.();
              }}
            />
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
