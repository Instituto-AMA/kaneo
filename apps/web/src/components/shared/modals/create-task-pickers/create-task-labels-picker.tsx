import { Check, Plus, Search, Tag, TagIcon, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { resolveLabelColor } from "@/lib/label-color";
import { toast } from "@/lib/toast";

type LabelColor =
  | "gray"
  | "dark-gray"
  | "purple"
  | "teal"
  | "green"
  | "yellow"
  | "orange"
  | "pink"
  | "red"
  | "blue"
  | "sky"
  | "cyan"
  | "fuchsia";

export type CreateTaskLabel = {
  id: string;
  name: string;
  color: string;
  taskId: string | null;
  workspaceId: string;
  createdAt: string;
};

type WorkspaceLabel = {
  id: string;
  name: string;
  color: string;
  taskId?: string | null;
  workspaceId?: string | null;
  createdAt: string;
};

type PopoverStep = "select" | "color";

type CreateTaskLabelsPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: CreateTaskLabel[];
  onChange: (
    next: CreateTaskLabel[] | ((prev: CreateTaskLabel[]) => CreateTaskLabel[]),
  ) => void;
  workspaceLabels: WorkspaceLabel[];
  workspaceId: string | undefined;
  canCreateLabel: boolean;
  onCreateLabel: (input: {
    name: string;
    color: string;
    workspaceId: string;
  }) => Promise<WorkspaceLabel>;
};

export function CreateTaskLabelsPicker({
  open,
  onOpenChange,
  labels,
  onChange,
  workspaceLabels,
  workspaceId,
  canCreateLabel,
  onCreateLabel,
}: CreateTaskLabelsPickerProps) {
  const { t } = useTranslation();

  const [step, setStep] = useState<PopoverStep>("select");
  const [searchValue, setSearchValue] = useState("");
  const [selectedColor, setSelectedColor] = useState<LabelColor>("gray");
  const [newLabelName, setNewLabelName] = useState("");
  const [isCreatingLabel, setIsCreatingLabel] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(true);

  const labelColors = useMemo(
    () =>
      [
        {
          value: "gray" as LabelColor,
          labelKey: "stone" as const,
          color: "var(--color-stone-500)",
        },
        {
          value: "dark-gray" as LabelColor,
          labelKey: "slate" as const,
          color: "var(--color-slate-500)",
        },
        {
          value: "purple" as LabelColor,
          labelKey: "lavender" as const,
          color: "var(--color-violet-500)",
        },
        {
          value: "teal" as LabelColor,
          labelKey: "sage" as const,
          color: "var(--color-emerald-600)",
        },
        {
          value: "green" as LabelColor,
          labelKey: "forest" as const,
          color: "var(--color-green-600)",
        },
        {
          value: "yellow" as LabelColor,
          labelKey: "amber" as const,
          color: "var(--color-amber-600)",
        },
        {
          value: "orange" as LabelColor,
          labelKey: "terracotta" as const,
          color: "var(--color-orange-600)",
        },
        {
          value: "pink" as LabelColor,
          labelKey: "rose" as const,
          color: "var(--color-rose-600)",
        },
        {
          value: "red" as LabelColor,
          labelKey: "crimson" as const,
          color: "var(--color-red-600)",
        },
        {
          value: "blue" as LabelColor,
          labelKey: "ocean" as const,
          color: "var(--color-blue-600)",
        },
        {
          value: "sky" as LabelColor,
          labelKey: "sky" as const,
          color: "var(--color-sky-500)",
        },
        {
          value: "cyan" as LabelColor,
          labelKey: "lagoon" as const,
          color: "var(--color-cyan-600)",
        },
        {
          value: "fuchsia" as LabelColor,
          labelKey: "orchid" as const,
          color: "var(--color-fuchsia-600)",
        },
      ].map(({ labelKey, ...rest }) => ({
        ...rest,
        label: t(`common:modals.createTask.labelColors.${labelKey}`),
      })),
    [t],
  );

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (open && step === "select" && searchInputRef.current) {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(
        () => searchInputRef.current?.focus(),
        100,
      );
    }
  }, [open, step]);

  const trimmedSearchValue = searchValue.trim();

  const filteredLabels = (() => {
    const searchFiltered = workspaceLabels.filter((label) =>
      label.name.toLowerCase().includes(trimmedSearchValue.toLowerCase()),
    );

    const labelMap = new Map<string, WorkspaceLabel>();
    for (const label of searchFiltered) {
      const existing = labelMap.get(label.name);
      if (!existing || (label.taskId === null && existing.taskId !== null)) {
        labelMap.set(label.name, label);
      }
    }

    return Array.from(labelMap.values());
  })();

  const isCreatingNewLabel =
    trimmedSearchValue.length > 0 &&
    !workspaceLabels.some(
      (label) => label.name.toLowerCase() === trimmedSearchValue.toLowerCase(),
    );

  const resetPopover = () => {
    setStep("select");
    setSearchValue("");
    setNewLabelName("");
    setSelectedColor("gray");
  };

  const handleClose = () => {
    onOpenChange(false);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(resetPopover, 200);
  };

  const toggleLabel = (labelName: string) => {
    const existingLabel = labels.find((l) => l.name === labelName);
    if (existingLabel) {
      onChange(labels.filter((l) => l.name !== labelName));
    } else {
      const workspaceLabel =
        workspaceLabels.find(
          (l) => l.name === labelName && l.taskId === null,
        ) ?? workspaceLabels.find((l) => l.name === labelName);
      if (workspaceLabel) {
        onChange([
          ...labels,
          {
            id: workspaceLabel.id,
            name: workspaceLabel.name,
            color: workspaceLabel.color,
            taskId: workspaceLabel.taskId ?? null,
            workspaceId: workspaceLabel.workspaceId || "",
            createdAt: workspaceLabel.createdAt,
          },
        ]);
      }
    }
  };

  const handleCreateNewClick = () => {
    if (!trimmedSearchValue) return;
    setNewLabelName(trimmedSearchValue);
    setStep("color");
  };

  const handleColorSelect = async (color: LabelColor) => {
    setSelectedColor(color);

    if (isCreatingLabel || !newLabelName.trim() || !workspaceId) return;

    setIsCreatingLabel(true);
    try {
      const createdLabel = await onCreateLabel({
        name: newLabelName.trim(),
        color,
        workspaceId,
      });

      const newLabel: CreateTaskLabel = {
        id: createdLabel.id,
        name: createdLabel.name,
        color: createdLabel.color,
        taskId: createdLabel.taskId ?? null,
        workspaceId: createdLabel.workspaceId ?? workspaceId,
        createdAt: createdLabel.createdAt,
      };

      onChange((prev) => [...prev, newLabel]);
      toast.success(t("common:modals.createTask.labelCreated"), {
        icon: TagIcon,
      });
      handleClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("common:modals.createTask.labelCreateError"),
      );
    } finally {
      if (activeRef.current) setIsCreatingLabel(false);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          onOpenChange(true);
        } else {
          handleClose();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            labels.length > 0 && "bg-accent/30 text-foreground",
          )}
        >
          <Tag className="size-3.5 shrink-0" />
          <span>
            {labels.length > 0
              ? t("common:modals.createTask.labelsSelected", {
                  count: labels.length,
                })
              : t("common:modals.createTask.labels")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        {step === "select" && (
          <div className="w-full">
            <div className="flex items-center gap-2 p-2 border-b border-border">
              <Search className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
              <input
                ref={searchInputRef}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder={t("common:modals.createTask.searchLabels")}
                className="w-full bg-transparent border-none text-foreground text-base focus:outline-none placeholder:text-muted-foreground sm:text-xs"
              />
            </div>

            <div className="max-h-60 overflow-y-auto py-1">
              {filteredLabels.length === 0 &&
                trimmedSearchValue.length === 0 && (
                  <span className="block px-3 py-2 text-xs text-muted-foreground">
                    {t("common:modals.createTask.noLabelsFound")}
                  </span>
                )}
              {filteredLabels.map((label) => (
                <button
                  key={label.id}
                  type="button"
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs hover:bg-accent/50 text-left transition-colors"
                  onClick={() => toggleLabel(label.name)}
                >
                  <div className="flex-shrink-0 w-3.5 flex justify-center">
                    {labels.some((l) => l.name === label.name) && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: resolveLabelColor(label.color),
                    }}
                  />
                  <span className="min-w-0 flex-1 truncate">{label.name}</span>
                </button>
              ))}

              {canCreateLabel &&
                isCreatingNewLabel &&
                filteredLabels.length > 0 && (
                  <div className="border-t border-border my-1" />
                )}
              {canCreateLabel && isCreatingNewLabel && (
                <button
                  type="button"
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-accent/50 text-left"
                  onClick={handleCreateNewClick}
                >
                  <div className="flex-shrink-0 w-3 flex justify-center">
                    <Plus className="w-3 h-3" />
                  </div>
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        labelColors.find((c) => c.value === selectedColor)
                          ?.color || "var(--color-neutral-400)",
                    }}
                  />
                  <span className="truncate">
                    {t("common:modals.createTask.createLabel", {
                      name: trimmedSearchValue,
                    })}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
        {step === "color" && (
          <div className="w-auto">
            <div className="flex items-center justify-between p-2 border-b border-border">
              <span className="text-xs font-medium">
                {t("common:modals.createTask.chooseColor")}
              </span>
              <button
                type="button"
                aria-label={t("common:actions.back")}
                onClick={() => setStep("select")}
                className="w-5 h-5 flex items-center justify-center hover:bg-accent/50 rounded"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto py-1">
              {labelColors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  disabled={isCreatingLabel}
                  className={cn(
                    "w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-accent/50 text-left disabled:opacity-50",
                    selectedColor === color.value && "bg-accent/30",
                  )}
                  onClick={() => handleColorSelect(color.value)}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: color.color }}
                  />
                  <span className="truncate">{color.label}</span>
                  {selectedColor === color.value && (
                    <Check className="w-3 h-3 ml-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
