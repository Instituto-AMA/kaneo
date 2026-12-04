import { useTranslation } from "react-i18next";
import {
  type InlineSegment,
  parseReleaseNoteBlocks,
} from "./parse-release-notes";

type ReleaseNotesPreviewProps = {
  notes: string;
};

function renderSegments(segments: InlineSegment[]) {
  return segments.map((segment) => {
    if (segment.kind === "code") {
      return (
        <code
          key={segment.key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground"
        >
          {segment.text}
        </code>
      );
    }
    if (segment.kind === "bold") {
      return (
        <strong key={segment.key} className="font-medium text-foreground">
          {segment.text}
        </strong>
      );
    }
    return segment.text;
  });
}

export function ReleaseNotesPreview({ notes }: ReleaseNotesPreviewProps) {
  const { t } = useTranslation();
  const blocks = parseReleaseNoteBlocks(notes);

  if (blocks.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {t("settings:adminSystem.instance.updates.noNotes")}
      </p>
    );
  }

  return (
    <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
      {blocks.map((block) => {
        if (block.kind === "heading") {
          return (
            <h4
              key={block.key}
              className="pt-1 font-medium text-foreground tracking-tight first:pt-0"
            >
              {block.text}
            </h4>
          );
        }
        if (block.kind === "bullet") {
          return (
            <div key={block.key} className="flex items-start gap-2 pl-1">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/60"
              />
              <span className="min-w-0 flex-1">
                {renderSegments(block.segments)}
              </span>
            </div>
          );
        }
        return <p key={block.key}>{renderSegments(block.segments)}</p>;
      })}
    </div>
  );
}
