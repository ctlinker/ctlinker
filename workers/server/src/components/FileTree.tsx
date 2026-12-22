import { useEffect, useState } from "preact/hooks";
import type { VfsNode } from "../lib/fs";

interface FileTreeProps {
  tree: VfsNode;
  totalFiles: number;
  activePath: string;
}

export function FileTree({ tree, totalFiles, activePath }: FileTreeProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onToggle = () => setSidebarOpen((prev) => !prev);
    const onClose = () => setSidebarOpen(false);

    window.addEventListener("workspace:toggle-sidebar", onToggle);
    window.addEventListener("workspace:close-drawers", onClose);
    return () => {
      window.removeEventListener("workspace:toggle-sidebar", onToggle);
      window.removeEventListener("workspace:close-drawers", onClose);
    };
  }, []);

  const toggleDir = (dirPath: string) => {
    setCollapsed((prev) => ({ ...prev, [dirPath]: !prev[dirPath] }));
  };

  const handleLinkClick = (path: string) => {
    window.dispatchEvent(new CustomEvent("workspace:ui-open", { detail: { path } }));
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const renderNode = (node: VfsNode, depth: number) => {
    if (node.kind === "dir") {
      const isOpen = !collapsed[node.path];
      return (
        <div key={node.path} class={depth > 0 ? "mt-0.5" : ""}>
          <button
            type="button"
            onClick={() => toggleDir(node.path)}
            style={{ paddingLeft: `${depth * 12 + 6}px` }}
            class="sidebar-dir"
          >
            <span class="text-[10px] text-muted w-3 inline-block">{isOpen ? "▾" : "▸"}</span>
            <span>{node.name}</span>
          </button>
          {isOpen && node.children?.map((child) => renderNode(child, depth + 1))}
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
        <span class={`sidebar-badge sidebar-badge--${entry.type}`}>{entry.type}</span>
      </a>
    );
  };

  return (
    <aside class={`sidebar ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
      <div class="sidebar-header">
        <span>Explorer</span>
        <span class="sidebar-count">{totalFiles} files</span>
      </div>

      <nav class="sidebar-tree">{renderNode(tree, 0)}</nav>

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
