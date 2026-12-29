import { ListTree, Plus, Unlink } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { barIconButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import {
  type BulkPopoverControlProps,
  useBulkPopoverState,
} from "./use-bulk-popover-state";

const NO_PARENT = "__none__";
const NEW_PARENT = "__new__";

export type ParentCandidate = { id: string; label: string };

type BulkParentPopoverProps = BulkPopoverControlProps & {
  candidates: ParentCandidate[];
  canCreate: boolean;
  onSelect: (parentId: string | null) => void;
  onCreate: (title: string) => void;
  returnFocus?: () => HTMLElement | null;
};

/**
 * Turns the selected tasks into subtasks of an existing task or of a new one
 * named after the search text, or lifts them back to top-level tasks.
 */
export function BulkParentPopover({
  candidates,
  canCreate,
  onSelect,
  onCreate,
  onDismiss,
  onOpenStateChange,
  returnFocus,
  disabled = false,
  forceClose = false,
}: BulkParentPopoverProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const { open, onOpenChange, close, openedByRequest } = useBulkPopoverState({
    picker: "parent",
    disabled,
    forceClose,
    onOpen: () => setQuery(""),
    onDismiss,
    onOpenStateChange,
  });
  const label = t("tasks:bulk.setParent");
  const title = query.trim();

  const options = useMemo<OptionMenuItem[]>(
    () => [
      ...(canCreate && title
        ? [
            {
              value: NEW_PARENT,
              label: t("tasks:bulk.createParent", { title }),
              icon: <Plus />,
              pinned: true,
            },
          ]
        : []),
      {
        value: NO_PARENT,
        label: t("tasks:bulk.removeParent"),
        icon: <Unlink />,
        pinned: !title,
      },
      ...candidates.map((candidate) => ({
        value: candidate.id,
        label: candidate.label,
      })),
    ],
    [candidates, canCreate, title, t],
  );

  const select = (value: string) => {
    close();
    if (value === NEW_PARENT) onCreate(title);
    else onSelect(value === NO_PARENT ? null : value);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <BarTooltip label={label} disabled={open}>
        <PopoverTrigger
          render={
            <button
              type="button"
              disabled={disabled}
              className={barIconButtonClass}
            />
          }
        >
          <ListTree />
          <span className="sr-only">{label}</span>
        </PopoverTrigger>
      </BarTooltip>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-80 p-0"
        finalFocus={() => (openedByRequest() && returnFocus?.()) || true}
      >
        <OptionMenu
          label={label}
          placeholder={t("tasks:bulk.parentPlaceholder")}
          options={options}
          onSelect={select}
          onQueryChange={setQuery}
          // Task ids are numbers, so a digit is a search, not a shortcut.
          disableNumberShortcuts
        />
      </PopoverContent>
    </Popover>
  );
}
