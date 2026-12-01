import { useTranslation } from "react-i18next";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxValue,
} from "@/components/ui/combobox";
import type { BlockedByOption } from "./blocked-by-options";

type MilestoneBlockedByFieldProps = {
  id: string;
  options: BlockedByOption[];
  value: BlockedByOption[];
  onValueChange: (value: BlockedByOption[]) => void;
  describedBy?: string;
};

/** Picks the milestones that must end before this one starts. */
export function MilestoneBlockedByField({
  id,
  options,
  value,
  onValueChange,
  describedBy,
}: MilestoneBlockedByFieldProps) {
  const { t } = useTranslation();

  return (
    <Combobox
      items={options}
      multiple
      value={value}
      onValueChange={(next, details) => {
        // Escape on a closed list would clear every pick; let it close the
        // dialog instead, as Escape does everywhere else in the form.
        if (details.reason === "escape-key") {
          details.allowPropagation();
          return;
        }
        onValueChange(next);
      }}
      isItemEqualToValue={(item, selected) => item.value === selected.value}
    >
      <ComboboxChips>
        <ComboboxValue>
          {(selected: BlockedByOption[]) => (
            <>
              {selected.map((item) => (
                <ComboboxChip aria-label={item.label} key={item.value}>
                  {item.label}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
                aria-describedby={describedBy}
                placeholder={
                  selected.length
                    ? undefined
                    : t("tasks:milestones.blockedByPlaceholder")
                }
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxPopup>
        <ComboboxEmpty>{t("tasks:milestones.blockedByEmpty")}</ComboboxEmpty>
        <ComboboxList>
          {(item: BlockedByOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="truncate">{item.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
