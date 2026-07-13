import { FileCode2 } from "lucide-react";

export function CitationChip({
  filePath,
  startLine,
  endLine,
}: {
  filePath: string;
  startLine: number;
  endLine: number;
}) {
  return (
    <span className="mx-0.5 inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 align-middle font-mono text-[12px] text-primary">
      <FileCode2 className="size-3" />
      {filePath}:{startLine}
      {endLine !== startLine ? `-${endLine}` : ""}
    </span>
  );
}
