import { Check, Triangle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export const ESTIMATE_SHORTCUT_POINTS = [0, 1, 2, 3, 5, 8, 13, 21] as const;

type EstimatePickerContentProps = {
  /** Current estimate value. `null` = explicitly No estimate, `undefined` = mixed/unspecified (bulk). */
  value: number | null | undefined;
  onSelect: (value: number | null) => void;
  disabled?: boolean;
};

export function EstimatePickerContent({
  value,
  onSelect,
  disabled = false,
}: EstimatePickerContentProps) {
  const { t } = useTranslation();
  const [draftValue, setDraftValue] = useState(
    typeof value === "number" ? String(value) : "",
  );
  const [invalidInput, setInvalidInput] = useState(false);

  const trimmed = draftValue.trim();
  const parsedCustom = (() => {
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return num >= 0 && num <= 100 ? num : null;
  })();

  const isOutOfRange = trimmed.length > 0 && parsedCustom === null;

  const submitCustom = () => {
    if (disabled) return;
    if (parsedCustom !== null) {
      setInvalidInput(false);
      onSelect(parsedCustom);
    } else if (trimmed.length > 0) {
      setInvalidInput(true);
    }
  };

  return (
    <div>
      <div className="flex h-10 items-center gap-1.5 border-border/80 border-b px-2.5">
        <input
          type="number"
          min={0}
          max={100}
          step={1}
          autoFocus
          disabled={disabled}
          value={draftValue}
          onChange={(event) => {
            setDraftValue(event.target.value);
            if (invalidInput) setInvalidInput(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              submitCustom();
            }
          }}
          aria-invalid={invalidInput || undefined}
          aria-label={t("tasks:estimate.customPlaceholder")}
          placeholder={t("tasks:estimate.customPlaceholder")}
          className="h-7 min-w-0 flex-1 bg-transparent px-1 text-[13px] text-foreground tabular-nums outline-none placeholder:text-muted-foreground"
        />
        {parsedCustom !== null && (
          <Button
            type="button"
            size="xs"
            variant="secondary"
            disabled={disabled}
            onClick={submitCustom}
          >
            {t("tasks:estimate.applyPoints", { count: parsedCustom })}
          </Button>
        )}
      </div>
      {(invalidInput || isOutOfRange) && (
        <p
          role="alert"
          className="border-border/60 border-b px-3 py-1.5 text-destructive-foreground text-xs"
        >
          {t("tasks:estimate.rangeHint")}
        </p>
      )}
      <div className="p-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(null)}
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground disabled:pointer-events-none disabled:opacity-50",
            value === null && "bg-accent/50 font-medium text-foreground",
          )}
        >
          <span className="flex-1">{t("tasks:estimate.noEstimate")}</span>
          {value === null && (
            <Check
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          )}
        </button>
        <div className="my-1 h-px bg-border/60" />
        <div className="max-h-56 overflow-y-auto">
          {ESTIMATE_SHORTCUT_POINTS.map((pts) => {
            const selected = value === pts;
            return (
              <button
                key={pts}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(pts)}
                className={cn(
                  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-foreground outline-none hover:bg-accent focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-50",
                  selected && "bg-accent/50 font-medium",
                )}
              >
                <Triangle className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1 tabular-nums">
                  {t("tasks:estimate.pointsCount", { count: pts })}
                </span>
                {selected && (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
