export type InlineSegment =
  | { kind: "code"; text: string; key: string }
  | { kind: "bold"; text: string; key: string }
  | { kind: "text"; text: string; key: string };

export type ReleaseNoteBlock =
  | { kind: "heading"; text: string; key: string }
  | { kind: "bullet"; segments: InlineSegment[]; key: string }
  | { kind: "paragraph"; segments: InlineSegment[]; key: string };

export function parseInlineSegments(text: string): InlineSegment[] {
  const counts = new Map<string, number>();
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((segment) => {
    const count = (counts.get(segment) ?? 0) + 1;
    counts.set(segment, count);
    const key = `${segment}:${count}`;

    if (
      segment.startsWith("`") &&
      segment.endsWith("`") &&
      segment.length > 2
    ) {
      return { kind: "code", text: segment.slice(1, -1), key };
    }
    if (
      segment.startsWith("**") &&
      segment.endsWith("**") &&
      segment.length > 4
    ) {
      return { kind: "bold", text: segment.slice(2, -2), key };
    }
    return { kind: "text", text: segment, key };
  });
}

export function parseReleaseNoteBlocks(notes: string): ReleaseNoteBlock[] {
  const lines = notes
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const lineCounts = new Map<string, number>();

  return lines.map((line) => {
    const count = (lineCounts.get(line) ?? 0) + 1;
    lineCounts.set(line, count);
    const key = `${line}:${count}`;

    if (line.startsWith("### ") || line.startsWith("## ")) {
      return { kind: "heading", text: line.replace(/^#{2,3}\s+/, ""), key };
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      return {
        kind: "bullet",
        segments: parseInlineSegments(line.slice(2)),
        key,
      };
    }
    return {
      kind: "paragraph",
      segments: parseInlineSegments(line),
      key,
    };
  });
}
