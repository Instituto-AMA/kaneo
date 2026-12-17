import { Check, FolderKanban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";

type ProjectOption = {
  id: string;
  name: string;
};

type CreateTaskProjectPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectOption[] | undefined;
  selectedProject: ProjectOption | undefined;
  disabled: boolean;
  lockedByAssets: boolean;
  onSelect: (projectId: string) => void;
};

export function CreateTaskProjectPicker({
  open,
  onOpenChange,
  projects,
  selectedProject,
  disabled,
  lockedByAssets,
  onSelect,
}: CreateTaskProjectPickerProps) {
  const { t } = useTranslation();

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={
            lockedByAssets
              ? t("common:modals.createTask.projectLockedByAssets")
              : undefined
          }
          className={cn(
            propertyChipClass,
            selectedProject && "bg-accent/30 text-foreground",
          )}
        >
          <FolderKanban className="size-3.5 shrink-0" />
          <span className="max-w-36 truncate">
            {selectedProject?.name ||
              t("common:modals.createTask.selectProject")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1" align="start">
        {lockedByAssets && (
          <p className="px-2 py-1.5 text-muted-foreground text-xs">
            {t("common:modals.createTask.projectLockedByAssets")}
          </p>
        )}
        <div className="max-h-60 space-y-0.5 overflow-y-auto">
          {!projects || projects.length === 0 ? (
            <p className="px-2 py-3 text-muted-foreground text-xs">
              {t("common:modals.createTask.noProjects")}
            </p>
          ) : (
            projects.map((workspaceProject) => (
              <button
                key={workspaceProject.id}
                type="button"
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 disabled:pointer-events-none disabled:opacity-50"
                disabled={disabled}
                onClick={() => onSelect(workspaceProject.id)}
              >
                <span className="truncate text-sm">
                  {workspaceProject.name}
                </span>
                {selectedProject?.id === workspaceProject.id && (
                  <Check className="ml-auto h-4 w-4 shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
