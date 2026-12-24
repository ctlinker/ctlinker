import { useEffect, useMemo, useState } from "preact/hooks";
import { matchesQuery, type VfsNode } from "../lib/fs";

interface FileTreeProps {
  tree: VfsNode;
  totalFiles: number;
  activePath: string;
}

function filterTree(node: VfsNode, query: string): VfsNode | null {
  if (node.kind === "file") {
    const entry = node.entry;
    if (!entry) return null;
    return matchesQuery(entry, query) ? node : null;
  }

  const children = (node.children ?? [])
    .map((child) => filterTree(child, query))
    .filter((child): child is VfsNode => child !== null);

  if (!children.length) return null;
  return { ...node, children };
}

export function FileTree({ tree, totalFiles, activePath }: FileTreeProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onToggle = () => setSidebarOpen((prev) => !prev);
    const onClose = () => setSidebarOpen(false);
    const onSetSearch = (e: Event) => {
      const { query: nextQuery } = (e as CustomEvent<{ query: string }>).detail;
      setQuery(nextQuery);
      if (window.innerWidth < 1024) setSidebarOpen(true);
    };

    window.addEventListener("workspace:toggle-sidebar", onToggle);
    window.addEventListener("workspace:close-drawers", onClose);
    window.addEventListener("workspace:set-search", onSetSearch);
    return () => {
      window.removeEventListener("workspace:toggle-sidebar", onToggle);
      window.removeEventListener("workspace:close-drawers", onClose);
      window.removeEventListener("workspace:set-search", onSetSearch);
    };
  }, []);

  const trimmedQuery = query.trim().toLowerCase();
  const visibleTree = useMemo(
    () => (trimmedQuery ? filterTree(tree, trimmedQuery) : tree),
    [tree, trimmedQuery],
  );

  const toggleDir = (dirPath: string) => {
    setCollapsed((prev) => ({ ...prev, [dirPath]: !prev[dirPath] }));
  };

  const handleLinkClick = (path: string) => {
    window.dispatchEvent(
      new CustomEvent("workspace:ui-open", { detail: { path } }),
    );
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const renderNode = (node: VfsNode, depth: number) => {
    if (node.kind === "dir") {
      const isOpen = trimmedQuery ? true : !collapsed[node.path];
      return (
        <div key={node.path} class={depth > 0 ? "mt-0.5" : ""}>
          <button
            type="button"
            onClick={() => toggleDir(node.path)}
            style={{ paddingLeft: `${depth * 12 + 6}px` }}
            class="sidebar-dir"
          >
            <span class="text-[10px] text-muted w-3 inline-block">
              {isOpen ? "▾" : "▸"}
            </span>
            <span>{node.name}</span>
          </button>
          {isOpen &&
            node.children?.map((child) => renderNode(child, depth + 1))}
        </div>
      );
    }

    const entry = node.entry!;
    return (
      <a
        key={node.path}
        href={entry.href}
        data-active={activePath === entry.path ? "true" : "false"}
        onClick={() => handleLinkClick(entry.path)}
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
        class="sidebar-file"
      >
        <span class="truncate">{entry.name}</span>
        <span class={`sidebar-badge sidebar-badge--${entry.type}`}>
          {entry.type}
        </span>
      </a>
    );
  };

  return (
    <aside
      class={`sidebar ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
    >
      <div class="sidebar-header">
        <span>Explorer</span>
        <span class="sidebar-count">{totalFiles} files</span>
      </div>

      <div class="sidebar-search">
        <div class="sidebar-search-box">
          <svg
            class="w-3 h-3 text-muted shrink-0"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="text"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            placeholder="Search or #tag..."
            aria-label="Search notes or filter by #tag"
            class="sidebar-search-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              class="sidebar-search-clear"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <nav class="sidebar-tree">
        {visibleTree ? (
          renderNode(visibleTree, 0)
        ) : (
          <div class="px-2 py-3 text-muted text-[11px]">
            No matches for "{query.trim()}"
          </div>
        )}
      </nav>

      <div class="h-4 border-t border-hairline hatch-pattern shrink-0" />

      <div class="sidebar-footer">
        <div class="flex items-center justify-between text-muted">
          <span>STATUS</span>
          <span class="flex items-center gap-1.5 text-emerald-500">
            <span class="w-1.5 h-1.5 bg-emerald-500 inline-block" />
            <span>Available</span>
          </span>
        </div>
        <div class="flex items-center justify-between text-muted">
          <span>LOCATION</span>
          <span class="text-secondary">Abidjan, CI</span>
        </div>
      </div>
    </aside>
  );
}
