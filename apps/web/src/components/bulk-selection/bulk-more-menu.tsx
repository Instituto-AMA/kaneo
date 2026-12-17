import {
  Archive,
  ArchiveRestore,
  MoreHorizontal,
  Search,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { barIconButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import {
  type BulkPopoverControlProps,
  useBulkPopoverState,
} from "./use-bulk-popover-state";

type BulkMoreMenuProps = BulkPopoverControlProps & {
  onSearch: () => void;
  onMoveToPlanned?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
};

export function BulkMoreMenu({
  onSearch,
  onMoveToPlanned,
  onArchive,
  onDelete,
  onDismiss,
  onOpenStateChange,
  disabled = false,
  forceClose = false,
}: BulkMoreMenuProps) {
  const { t } = useTranslation();
  const { open, onOpenChange } = useBulkPopoverState({
    disabled,
    forceClose,
    onDismiss,
    onOpenStateChange,
  });
  const label = t("tasks:bulk.moreActions");

  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <BarTooltip label={label} disabled={open}>
        <MenuTrigger
          render={
            <button
              type="button"
              disabled={disabled}
              aria-label={label}
              className={barIconButtonClass}
            />
          }
        >
          <MoreHorizontal />
        </MenuTrigger>
      </BarTooltip>
      <MenuPopup side="top" align="end" sideOffset={8} className="min-w-52">
        <MenuItem onClick={onSearch}>
          <Search />
          {t("tasks:bulk.searchActions")}
        </MenuItem>
        {(onMoveToPlanned || onArchive) && <MenuSeparator />}
        {onMoveToPlanned && (
          <MenuItem onClick={onMoveToPlanned}>
            <ArchiveRestore />
            {t("tasks:bulk.moveToPlanned")}
          </MenuItem>
        )}
        {onArchive && (
          <MenuItem onClick={onArchive}>
            <Archive />
            {t("tasks:bulk.archive")}
          </MenuItem>
        )}
        {onDelete && (
          <>
            <MenuSeparator />
            <MenuItem variant="destructive" onClick={onDelete}>
              <Trash2 />
              {t("tasks:bulk.delete")}
            </MenuItem>
          </>
        )}
      </MenuPopup>
    </Menu>
  );
}
