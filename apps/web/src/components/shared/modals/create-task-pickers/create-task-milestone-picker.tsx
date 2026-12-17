import { Milestone, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import { errorMessage } from "@/components/project/error-message";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useCreateMilestone from "@/hooks/mutations/milestone/use-create-milestone";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";

type CreateTaskMilestonePickerProps = {
  projectId: string;
  value: string;
  onChange: (milestoneId: string) => void;
  canManageMilestones?: boolean;
};

export function CreateTaskMilestonePicker({
  projectId,
  value,
  onChange,
  canManageMilestones = false,
}: CreateTaskMilestonePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data: milestones = [], isPending } = useGetMilestones(projectId);
  const { mutateAsync: createMilestone, isPending: isCreating } =
    useCreateMilestone();

  const selectedMilestone = value
    ? milestones.find((item) => item.id === value)
    : undefined;

  const trimmedQuery = query.trim();
  const hasExactMatch = milestones.some(
    (item) => item.name.toLowerCase() === trimmedQuery.toLowerCase(),
  );

  const options: OptionMenuItem[] = [
    {
      value: "__none__",
      label: t("tasks:milestones.noMilestone"),
      selected: !value,
      pinned: true,
    },
    ...milestones.map((item) => ({
      value: item.id,
      label: item.name,
      icon: <Milestone className="size-4" />,
      selected: item.id === value,
    })),
    ...(projectId && trimmedQuery && !hasExactMatch && canManageMilestones
      ? [
          {
            value: "__create__",
            label: t("tasks:milestones.createNamed", { name: trimmedQuery }),
            icon: <Plus className="size-4" />,
            pinned: true,
          },
        ]
      : []),
  ];

  const handleSelect = async (next: string) => {
    if (isCreating) return;
    if (next === "__none__") {
      setOpen(false);
      setQuery("");
      onChange("");
      return;
    }
    if (next === "__create__") {
      if (!projectId || !trimmedQuery) return;
      try {
        const created = await createMilestone({
          projectId,
          name: trimmedQuery,
        });
        onChange(created.id);
        setOpen(false);
        setQuery("");
      } catch (error) {
        toast.error(errorMessage(error, t("tasks:milestones.saveError")));
      }
      return;
    }
    setOpen(false);
    setQuery("");
    onChange(next);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (isCreating) return;
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            selectedMilestone && "bg-accent/30 text-foreground",
          )}
        >
          <Milestone className="size-3.5 shrink-0" />
          <span className="max-w-36 truncate">
            {selectedMilestone?.name ?? t("common:modals.createTask.milestone")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <OptionMenu
          label={t("common:modals.createTask.milestone")}
          placeholder={t("tasks:milestones.searchPlaceholder")}
          options={options}
          onSelect={(selected) => void handleSelect(selected)}
          onQueryChange={setQuery}
          status={
            !projectId
              ? t("common:modals.createTask.chooseProjectFirst")
              : isPending
                ? t("common:empty.loading")
                : undefined
          }
        />
      </PopoverContent>
    </Popover>
  );
}
