import type { ReactElement } from "react";
import { ShortcutTooltipLabel } from "@/components/shortcuts/shortcut-tooltip-label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ShortcutId } from "@/lib/shortcuts/catalog";
import { useCompactBar } from "./use-compact-bar";

type BarTooltipProps = {
  label: string;
  shortcutId?: ShortcutId;
  onlyWhenCompact?: boolean;
  children: ReactElement;
};

export function BarTooltip({
  label,
  shortcutId,
  onlyWhenCompact = false,
  children,
}: BarTooltipProps) {
  const compact = useCompactBar();
  if (onlyWhenCompact && !compact) return children;
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="top">
        <ShortcutTooltipLabel label={label} shortcutId={shortcutId} />
      </TooltipContent>
    </Tooltip>
  );
}
