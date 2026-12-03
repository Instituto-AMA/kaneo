import { Archive, MoreHorizontal, Search, Trash2 } from "lucide-react";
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

type BulkMoreMenuProps = {
  onSearch: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
};

export function BulkMoreMenu({
  onSearch,
  onArchive,
  onDelete,
}: BulkMoreMenuProps) {
  const { t } = useTranslation();
  const label = t("tasks:bulk.moreActions");

  return (
    <Menu>
      <BarTooltip label={label}>
        <MenuTrigger
          render={
            <button
              type="button"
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
        {onArchive && (
          <>
            <MenuSeparator />
            <MenuItem onClick={onArchive}>
              <Archive />
              {t("tasks:bulk.archive")}
            </MenuItem>
          </>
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
