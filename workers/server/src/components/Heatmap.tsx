interface HeatmapProps {
  cols?: number;
  rows?: number;
  contributions?: number;
  handle?: string;
}

export function Heatmap({
  cols = 30,
  rows = 7,
  contributions = 842,
  handle = "@ctlinker",
}: HeatmapProps) {
  const columns = Array.from({ length: cols }, (_, c) =>
    Array.from({ length: rows }, (_, r) => {
      const seed = (c * 17 + r * 31 + (c % 5) * 7) % 19;
      let level = 0;
      if (seed > 15) level = 4;
      else if (seed > 12) level = 3;
      else if (seed > 8) level = 2;
      else if (seed > 4) level = 1;
      const commits = level === 0 ? 0 : level * 3 + (seed % 3);
      return { level, title: `${commits} commits · W${c + 1}D${r + 1}` };
    }),
  );

  return (
    <div class="p-6 border-b border-hairline">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div class="font-mono text-xs flex items-center gap-2">
          <span class="text-accent font-semibold">&gt; heatmap</span>
          <span class="text-secondary">{contributions} contributions in the last year</span>
        </div>
        <span class="font-mono text-[11px] text-muted">{handle}</span>
      </div>
      <div class="heatmap-box">
        <div class="flex gap-[3px] min-w-max">
          {columns.map((col, cIdx) => (
            <div key={cIdx} class="flex flex-col gap-[3px]">
              {col.map((cell, rIdx) => (
                <div
                  key={rIdx}
                  title={cell.title}
                  class={`heatmap-cell heatmap-cell--${cell.level}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
