const EDITABLE =
  "input, textarea, select, [contenteditable=''], [contenteditable='true'], .ProseMirror";
const POPUP =
  "[role='dialog'], [role='alertdialog'], [role='menu'], [role='listbox']";

/**
 * Whether a key press belongs to something else: a field keeps its own
 * undo, and an open dialog or menu owns the keyboard.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return Boolean(target.closest(EDITABLE) || target.closest(POPUP));
}
