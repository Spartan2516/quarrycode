import { Fragment } from "react";
import { CitationChip } from "@/components/chat/citation-chip";

const CITATION_PATTERN = /\[([^[\]:]+):(\d+)-(\d+)\]/g;

export function MessageContent({ content }: { content: string }) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  CITATION_PATTERN.lastIndex = 0;
  while ((match = CITATION_PATTERN.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <Fragment key={key++}>{content.slice(lastIndex, match.index)}</Fragment>
      );
    }
    parts.push(
      <CitationChip
        key={key++}
        filePath={match[1]}
        startLine={Number(match[2])}
        endLine={Number(match[3])}
      />
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push(<Fragment key={key++}>{content.slice(lastIndex)}</Fragment>);
  }

  return <span className="whitespace-pre-wrap">{parts}</span>;
}
