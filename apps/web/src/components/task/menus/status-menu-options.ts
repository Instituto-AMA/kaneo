import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { getColumnIcon } from "@/lib/column";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";

export type StatusColumn = {
  slug: string;
  name: string;
  icon?: string | null;
  isFinal: boolean;
};

type StatusMenuExtras = {
  includeBacklog?: boolean;
  backlogLabel?: string;
  includeArchived?: boolean;
  archivedLabel?: string;
};

export function statusMenuOptions(
  columns: StatusColumn[] | undefined,
  current: string | null | undefined,
  extras?: StatusMenuExtras,
): OptionMenuItem[] {
  const items: OptionMenuItem[] = (columns ?? []).map((column) => ({
    value: column.slug,
    label: getStatusDisplayLabel(column.slug, column.name),
    icon: getColumnIcon(column.slug, column.isFinal, column.icon),
    selected: column.slug === current,
  }));

  if (extras?.includeBacklog) {
    items.push({
      value: "planned",
      label: extras.backlogLabel ?? getStatusDisplayLabel("planned"),
      icon: getColumnIcon("planned"),
      selected: current === "planned",
    });
  }

  if (extras?.includeArchived) {
    items.push({
      value: "archived",
      label: extras.archivedLabel ?? getStatusDisplayLabel("archived"),
      icon: getColumnIcon("archived"),
      selected: current === "archived",
    });
  }

  return items;
}
