import CommentEditor from "@/components/activity/comment-editor";
import { cn } from "@/lib/cn";

type MarkdownRendererProps = {
  content: string;
  className?: string;
};

export function MarkdownRenderer({
  content,
  className,
}: MarkdownRendererProps) {
  return (
    <CommentEditor
      value={content}
      readOnly
      showBubbleMenu={false}
      proseClassName="kaneo-tiptap-prose"
      contentClassName="kaneo-tiptap-content"
      className={cn(
        "[&_.kaneo-tiptap-content_.ProseMirror]:max-h-none [&_.kaneo-tiptap-content_.ProseMirror]:overflow-visible [&_.kaneo-tiptap-content_.ProseMirror]:px-0 [&_.kaneo-tiptap-content_.ProseMirror]:py-0",
        className,
      )}
    />
  );
}
