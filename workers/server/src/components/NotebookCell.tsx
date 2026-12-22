import type { ComponentChildren } from "preact";

interface NotebookCellProps {
  index: number;
  language?: string;
  durationMs: number;
  code: ComponentChildren;
  outputLabel?: string;
  output?: ComponentChildren;
}

export function NotebookCell({
  index,
  language = "python",
  durationMs,
  code,
  outputLabel,
  output,
}: NotebookCellProps) {
  return (
    <div class="nb-cell">
      <div class="nb-cell-header">
        <span class="text-accent font-medium">
          In [{index}] · {language}
        </span>
        <span class="text-muted">{durationMs}ms</span>
      </div>
      <pre class="nb-cell-code">{code}</pre>
      {output && (
        <div class="nb-cell-output">
          {outputLabel && (
            <div class="font-mono text-[10px] text-muted uppercase mb-3">{outputLabel}</div>
          )}
          {output}
        </div>
      )}
    </div>
  );
}
