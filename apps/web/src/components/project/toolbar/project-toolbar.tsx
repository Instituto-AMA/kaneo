import { FilterX } from "lucide-react";
import { type ReactNode, useCallback, useId } from "react";
import { useTranslation } from "react-i18next";
import { DisplayMenu } from "@/components/project/display/display-menu";
import { DisplaySection } from "@/components/project/display/display-section";
import { FilterMenu } from "@/components/project/task-filters/filter-menu";
import { useFilterShortcuts } from "@/components/project/task-filters/use-filter-shortcuts";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ProjectSearch } from "./project-search";
import type { ProjectTaskView } from "./use-project-task-view";

type ProjectToolbarProps = {
  view: ProjectTaskView;
  display: ReactNode;
  actions?: ReactNode;
  /** Board cards only: offer unfolding subtasks beneath their parent. */
  showNestSubtasks?: boolean;
};

export function ProjectToolbar({
  view,
  display,
  actions,
  showNestSubtasks = false,
}: ProjectToolbarProps) {
  const { t } = useTranslation();
  const includeSubtasksId = useId();
  const nestSubtasksId = useId();
  const hasSearch = view.search.trim() !== "";
  const hasAnyFilter = view.filters.activeFilterCount > 0 || hasSearch;

  const clearAllFilters = useCallback(() => {
    view.filters.clearFilters();
    if (view.search) {
      view.setSearch("");
    }
  }, [view]);

  useFilterShortcuts(view.subjects, clearAllFilters);

  return (
    <>
      {actions && (
        <>
          {actions}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
        </>
      )}
      <ProjectSearch value={view.search} onChange={view.setSearch} />
      {hasAnyFilter && (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={clearAllFilters}
          title={t("tasks:filterMenu.showAllNoFilters")}
          aria-label={t("tasks:filterMenu.showAllNoFilters")}
          className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <FilterX className="size-3.5" />
          <span className="hidden md:inline">
            {t("tasks:filterMenu.showAll")}
          </span>
        </Button>
      )}
      <FilterMenu
        subjects={view.subjects}
        activeCount={view.filters.activeFilterCount}
        hasSearch={hasSearch}
        onClearAll={clearAllFilters}
      />
      <DisplayMenu>
        <DisplaySection>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={includeSubtasksId} className="text-sm">
              {t("tasks:display.includeSubtasks")}
            </label>
            <Switch
              id={includeSubtasksId}
              checked={view.filters.includeSubtasks}
              onCheckedChange={view.filters.setIncludeSubtasks}
            />
          </div>
          {showNestSubtasks && (
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={nestSubtasksId} className="text-sm">
                {t("tasks:display.nestSubtasks")}
              </label>
              <Switch
                id={nestSubtasksId}
                checked={view.filters.nestSubtasks}
                onCheckedChange={view.filters.setNestSubtasks}
              />
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={!view.filters.hasIncludeSubtasksOverride}
            onClick={() => view.filters.setIncludeSubtasks(null)}
          >
            {t("tasks:display.useProjectDefault")}
          </Button>
        </DisplaySection>
        {display}
      </DisplayMenu>
    </>
  );
}
