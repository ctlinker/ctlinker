import { useEffect, useMemo, useState } from "preact/hooks";

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionResponse {
  total?: Record<string, number>;
  contributions?: ContributionDay[];
}

interface HeatmapProps {
  username?: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function Heatmap({ username = "ctlinker" }: HeatmapProps) {
  const [days, setDays] = useState<ContributionDay[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [hovered, setHovered] = useState<ContributionDay | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ContributionResponse;
        if (cancelled) return;

        const list = data.contributions ?? [];
        const sum =
          data.total?.lastYear ?? list.reduce((acc, item) => acc + (item.count || 0), 0);
        setDays(list);
        setTotal(sum);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [username]);

  const { columns, monthLabels } = useMemo(() => {
    if (!days.length) {
      return {
        columns: [] as (ContributionDay | null)[][],
        monthLabels: [] as { col: number; label: string }[],
      };
    }

    const cols: (ContributionDay | null)[][] = [];
    const labels: { col: number; label: string }[] = [];
    let currentCol: (ContributionDay | null)[] = [];
    let lastMonth = -1;

    const firstDay = new Date(`${days[0].date}T00:00:00`).getDay();
    for (let i = 0; i < firstDay; i++) currentCol.push(null);

    for (const day of days) {
      const month = new Date(`${day.date}T00:00:00`).getMonth();
      if (currentCol.length === 0 && month !== lastMonth) {
        labels.push({ col: cols.length, label: MONTHS[month] });
        lastMonth = month;
      }

      currentCol.push(day);
      if (currentCol.length === 7) {
        cols.push(currentCol);
        currentCol = [];
      }
    }

    if (currentCol.length > 0) {
      while (currentCol.length < 7) currentCol.push(null);
      cols.push(currentCol);
    }

    return { columns: cols, monthLabels: labels };
  }, [days]);

  const subtitle =
    status === "loading"
      ? "loading GitHub contributions..."
      : status === "error"
        ? "unable to load contributions right now"
        : `${total ?? 0} contributions in the last year`;

  return (
    <div class="p-6 border-b border-hairline">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div class="font-mono text-xs flex items-center gap-2">
          <span class="text-accent font-semibold">&gt; heatmap</span>
          <span class="text-secondary">{subtitle}</span>
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          class="font-mono text-[11px] text-muted hover:text-accent transition-colors"
        >
          @{username}
        </a>
      </div>

      <div class="heatmap-box">
        {status === "loading" && (
          <div class="flex gap-[3px] min-w-max animate-pulse" aria-label="Loading heatmap">
            {Array.from({ length: 36 }).map((_, cIdx) => (
              <div key={cIdx} class="flex flex-col gap-[3px]">
                {Array.from({ length: 7 }).map((__, rIdx) => (
                  <div key={rIdx} class="heatmap-cell heatmap-cell--0" />
                ))}
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <div class="font-mono text-xs text-muted py-4">
            Could not fetch live contribution data from GitHub for @{username}.
          </div>
        )}

        {status === "ready" && (
          <div class="min-w-max">
            <div class="relative h-4 mb-1 font-mono text-[10px] text-muted">
              {monthLabels.map((m) => (
                <span
                  key={`${m.col}-${m.label}`}
                  class="absolute top-0"
                  style={{ left: `${m.col * 13}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
            <div class="flex gap-[3px]">
              {columns.map((col, cIdx) => (
                <div key={cIdx} class="flex flex-col gap-[3px]">
                  {col.map((cell, rIdx) =>
                    cell ? (
                      <div
                        key={cell.date}
                        title={`${cell.count} contribution${cell.count === 1 ? "" : "s"} on ${cell.date}`}
                        onMouseEnter={() => setHovered(cell)}
                        onMouseLeave={() => setHovered(null)}
                        class={`heatmap-cell heatmap-cell--${cell.level}`}
                      />
                    ) : (
                      <div key={`empty-${cIdx}-${rIdx}`} class="w-2.5 h-2.5" />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div class="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted">
        <span>
          {hovered
            ? `${hovered.count} contribution${hovered.count === 1 ? "" : "s"} on ${hovered.date}`
            : "Hover a square to inspect day"}
        </span>
        <div class="flex items-center gap-1">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} class={`heatmap-cell heatmap-cell--${level} inline-block`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
