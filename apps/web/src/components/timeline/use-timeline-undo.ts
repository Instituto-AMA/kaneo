import { useTranslation } from "react-i18next";
import { getModifierKeyText } from "@/lib/shortcuts/platform";
import { useShortcut } from "@/lib/shortcuts/use-shortcut";
import { stepTimelineHistory } from "./timeline-history";

/**
 * Ctrl+Z (⌘Z) takes back the last change made on a timeline and
 * Ctrl+Shift+Z or Ctrl+Y puts it again. Typing in a field or working in a
 * dialog keeps its own undo: the shortcut registry skips those. Returns the
 * undo keys for this platform, to show in the view's hint.
 */
export function useTimelineUndo(): string {
  const { t } = useTranslation();
  useShortcut("undoTimelineChange", () => void stepTimelineHistory("undo", t));
  useShortcut("redoTimelineChange", () => void stepTimelineHistory("redo", t));
  const modifier = getModifierKeyText();
  return modifier === "Ctrl" ? "Ctrl+Z" : `${modifier}Z`;
}
