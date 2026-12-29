import CommentEditor from "@/components/activity/comment-editor";
import { cn } from "@/lib/cn";

type DescriptionFieldProps = {
  value: string;
  onChange: (value: string) => void;
  /** Id of the visible label that names this field. */
  labelledBy?: string;
  /** Used as the accessible name when there is no visible label. */
  ariaLabel?: string;
  placeholder?: string;
  /** Scopes @mentions to the members of a project. */
  projectId?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  onSubmitShortcut?: () => void;
  onCancelShortcut?: () => void;
};

// Sized through the editor's own ProseMirror node, which is where its base
// padding, height and scrolling are set.
const EDITOR_SIZING =
  "[&_.kaneo-comment-editor-content_.ProseMirror]:min-h-24 [&_.kaneo-comment-editor-content_.ProseMirror]:max-h-72 [&_.kaneo-comment-editor-content_.ProseMirror]:px-[calc(--spacing(3)-1px)] [&_.kaneo-comment-editor-content_.ProseMirror]:pt-[calc(--spacing(2)-1px)] [&_.kaneo-comment-editor-content_.ProseMirror]:pb-2";

/**
 * The rich text editor dressed as a form field, for descriptions that live
 * outside a task (cycles, milestones, projects). Values are markdown. File
 * uploads stay off: they need a task to attach to.
 */
export function DescriptionField({
  value,
  onChange,
  labelledBy,
  ariaLabel,
  placeholder,
  projectId,
  autoFocus,
  disabled = false,
  invalid = false,
  className,
  onSubmitShortcut,
  onCancelShortcut,
}: DescriptionFieldProps) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      data-invalid={invalid || undefined}
      aria-disabled={disabled || undefined}
      className={cn(
        "relative w-full rounded-lg border border-input bg-background not-dark:bg-clip-padding text-foreground shadow-xs/5 ring-ring/24 transition-shadow focus-within:border-ring focus-within:shadow-none focus-within:ring-[3px] dark:bg-input/32",
        invalid &&
          "border-destructive/36 focus-within:border-destructive/64 focus-within:ring-destructive/16 dark:focus-within:ring-destructive/24",
        disabled && "opacity-64",
        className,
      )}
    >
      <CommentEditor
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        projectId={projectId}
        autoFocus={autoFocus}
        disabled={disabled}
        showQuickAttachButton={false}
        onSubmitShortcut={onSubmitShortcut}
        onCancelShortcut={onCancelShortcut}
        className={EDITOR_SIZING}
      />
    </div>
  );
}
