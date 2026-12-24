import { useMemo, useRef, useState } from "preact/hooks";
import { navigate } from "astro:transitions/client";
import type { GraphData, GraphEdge, GraphNode } from "../lib/graph";

interface NoteGraphProps {
  data: GraphData;
}

type FilterMode = "both" | "tag" | "semantic";

interface Point {
  x: number;
  y: number;
}

const WIDTH = 820;
const HEIGHT = 480;

const FOLDER_COLORS = ["#f97316", "#38bdf8", "#a78bfa", "#34d399", "#fbbf24"];

function computeInitialLayout(nodes: GraphNode[], edges: GraphEdge[]): Record<string, Point> {
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const radius = Math.min(WIDTH, HEIGHT) * 0.34;
  const pos: Record<string, Point> = {};

  nodes.forEach((node, idx) => {
    const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    pos[node.id] = {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });

  // Deterministic lightweight force simulation
  const vel: Record<string, Point> = {};
  for (const n of nodes) vel[n.id] = { x: 0, y: 0 };

  for (let iter = 0; iter < 140; iter++) {
    // Repulsion between every pair
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i].id;
        const b = nodes[j].id;
        const dx = pos[b].x - pos[a].x;
        const dy = pos[b].y - pos[a].y;
        const dist = Math.hypot(dx, dy) || 1;
        const force = 4200 / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        vel[a].x -= fx;
        vel[a].y -= fy;
        vel[b].x += fx;
        vel[b].y += fy;
      }
    }

    // Spring attraction along edges
    for (const edge of edges) {
      const a = pos[edge.source];
      const b = pos[edge.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const rest = 160 - edge.weight * 60;
      const force = (dist - rest) * 0.04 * (0.5 + edge.weight);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      vel[edge.source].x += fx;
      vel[edge.source].y += fy;
      vel[edge.target].x -= fx;
      vel[edge.target].y -= fy;
    }

    // Centering gravity + damping + bounds
    for (const node of nodes) {
      const p = pos[node.id];
      const v = vel[node.id];
      v.x = (v.x + (cx - p.x) * 0.008) * 0.82;
      v.y = (v.y + (cy - p.y) * 0.008) * 0.82;
      p.x = Math.max(70, Math.min(WIDTH - 70, p.x + v.x));
      p.y = Math.max(55, Math.min(HEIGHT - 55, p.y + v.y));
    }
  }

  return pos;
}

export function NoteGraph({ data }: NoteGraphProps) {
  const [mode, setMode] = useState<FilterMode>("both");
  const [minWeight, setMinWeight] = useState(0.08);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [positions, setPositions] = useState<Record<string, Point>>(() =>
    computeInitialLayout(data.nodes, data.edges),
  );

  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef<{ id: string; moved: boolean } | null>(null);

  const folderColorMap = useMemo(() => {
    const map = new Map<string, string>();
    const folders = Array.from(new Set(data.nodes.map((n) => n.folder))).sort();
    folders.forEach((f, idx) => map.set(f, FOLDER_COLORS[idx % FOLDER_COLORS.length]));
    return map;
  }, [data.nodes]);

  const visibleEdges = useMemo(() => {
    return data.edges.filter((edge) => {
      if (mode === "tag" && edge.sharedTags.length === 0) return false;
      if (mode === "semantic" && edge.semanticScore < minWeight) return false;
      if (mode === "both" && edge.weight < minWeight && edge.sharedTags.length === 0) return false;
      return true;
    });
  }, [data.edges, mode, minWeight]);

  const neighborIds = useMemo(() => {
    const set = new Set<string>();
    if (!hoveredId) return set;
    set.add(hoveredId);
    for (const edge of visibleEdges) {
      if (edge.source === hoveredId) set.add(edge.target);
      if (edge.target === hoveredId) set.add(edge.source);
    }
    return set;
  }, [hoveredId, visibleEdges]);

  const hoveredNode = useMemo(
    () => data.nodes.find((n) => n.id === hoveredId) ?? null,
    [data.nodes, hoveredId],
  );

  const hoveredEdges = useMemo(
    () =>
      hoveredId
        ? visibleEdges.filter((e) => e.source === hoveredId || e.target === hoveredId)
        : [],
    [hoveredId, visibleEdges],
  );

  const getSvgCoords = (e: PointerEvent): Point | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
    };
  };

  const onNodePointerDown = (e: PointerEvent, id: string) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    draggingRef.current = { id, moved: false };
  };

  const onSvgPointerMove = (e: PointerEvent) => {
    const dragging = draggingRef.current;
    if (!dragging) return;
    const pt = getSvgCoords(e);
    if (!pt) return;
    dragging.moved = true;
    setPositions((prev) => ({
      ...prev,
      [dragging.id]: {
        x: Math.max(55, Math.min(WIDTH - 55, pt.x)),
        y: Math.max(40, Math.min(HEIGHT - 40, pt.y)),
      },
    }));
  };

  const onNodePointerUp = (node: GraphNode) => {
    const dragging = draggingRef.current;
    draggingRef.current = null;
    if (dragging && !dragging.moved) {
      navigate(node.href);
    }
  };

  return (
    <div class="graph-shell">
      <div class="graph-toolbar">
        <div class="flex items-center gap-3">
          <div class="graph-modes" role="group" aria-label="Edge filter mode">
            {(["both", "tag", "semantic"] as FilterMode[]).map((item) => (
              <button
                key={item}
                type="button"
                data-active={mode === item ? "true" : "false"}
                onClick={() => setMode(item)}
                class="graph-mode-btn"
              >
                {item}
              </button>
            ))}
          </div>

          <label class="flex items-center gap-2 text-muted">
            <span class="hidden sm:inline">min weight</span>
            <input
              type="range"
              min="0"
              max="0.6"
              step="0.02"
              value={minWeight}
              onInput={(e) => setMinWeight(Number((e.target as HTMLInputElement).value))}
              class="w-20 accent-orange-500 cursor-pointer"
            />
            <span class="text-primary w-8">{minWeight.toFixed(2)}</span>
          </label>
        </div>

        <div class="flex items-center gap-3 text-muted">
          <span>
            <strong class="text-primary">{data.nodes.length}</strong> nodes
          </span>
          <span>
            <strong class="text-primary">{visibleEdges.length}</strong> edges
          </span>
          <button
            type="button"
            onClick={() => setPositions(computeInitialLayout(data.nodes, data.edges))}
            class="px-2 py-0.5 border border-hairline bg-canvas text-secondary hover:text-primary cursor-pointer transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      <div class="graph-canvas-wrap">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          class="graph-svg"
          onPointerMove={onSvgPointerMove}
          onPointerUp={() => {
            draggingRef.current = null;
          }}
        >
          {/* Edges */}
          {visibleEdges.map((edge) => {
            const a = positions[edge.source];
            const b = positions[edge.target];
            if (!a || !b) return null;
            const isHighlighted =
              hoveredId !== null && (edge.source === hoveredId || edge.target === hoveredId);
            const isDimmed = hoveredId !== null && !isHighlighted;
            const score =
              mode === "tag" ? edge.tagScore : mode === "semantic" ? edge.semanticScore : edge.weight;

            return (
              <line
                key={`${edge.source}-${edge.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isHighlighted ? "var(--accent)" : "var(--border-strong)"}
                stroke-width={isHighlighted ? 2.2 : 1 + score * 2}
                stroke-opacity={isDimmed ? 0.16 : isHighlighted ? 0.95 : 0.65}
                stroke-dasharray={edge.kind === "semantic" ? "4 3" : undefined}
              />
            );
          })}

          {/* Nodes */}
          {data.nodes.map((node) => {
            const pt = positions[node.id];
            if (!pt) return null;
            const color = folderColorMap.get(node.folder) ?? "#f97316";
            const isHovered = hoveredId === node.id;
            const isDimmed = hoveredId !== null && !neighborIds.has(node.id);
            const radius = 8 + Math.min(8, node.degree * 2);

            return (
              <g
                key={node.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                opacity={isDimmed ? 0.25 : 1}
                class="graph-node"
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onPointerDown={(e) => onNodePointerDown(e as unknown as PointerEvent, node.id)}
                onPointerUp={() => onNodePointerUp(node)}
              >
                {isHovered && (
                  <circle r={radius + 6} fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1" />
                )}
                <circle
                  r={radius}
                  fill="var(--bg-panel)"
                  stroke={isHovered ? "var(--accent)" : color}
                  stroke-width="2"
                />
                <circle r={3} fill={isHovered ? "var(--accent)" : color} />
                <text
                  y={radius + 15}
                  text-anchor="middle"
                  fill="var(--text-primary)"
                  font-family="var(--font-mono)"
                  font-size="11"
                >
                  {node.name.replace(/\.md$/i, "")}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div class="graph-inspector">
        {hoveredNode ? (
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span class="text-primary font-semibold">{hoveredNode.title}</span>
            <span class="text-muted">[{hoveredNode.folder}]</span>
            {hoveredEdges.length > 0 ? (
              <span class="text-accent">
                {hoveredEdges
                  .map((e) => {
                    const other = e.source === hoveredNode.id ? e.target : e.source;
                    const label = other.split("/").pop()?.replace(/\.md$/i, "") ?? other;
                    const reason = e.sharedTags.length
                      ? `#${e.sharedTags.join(", #")}`
                      : `tfidf ${e.semanticScore.toFixed(2)}`;
                    return `${label} (${reason})`;
                  })
                  .join(" · ")}
              </span>
            ) : (
              <span class="text-muted">no edges above threshold</span>
            )}
          </div>
        ) : (
          <span>Hover a node to inspect links · Drag to rearrange · Click to open note</span>
        )}

        <div class="flex items-center gap-3">
          {Array.from(folderColorMap.entries()).map(([folder, color]) => (
            <span key={folder} class="flex items-center gap-1.5 text-[10px]">
              <span class="w-2 h-2 inline-block" style={{ backgroundColor: color }} />
              <span>{folder}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
