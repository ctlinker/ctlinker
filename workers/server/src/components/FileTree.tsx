import { useEffect, useState } from "preact/hooks";
import type { VfsEntry } from "../lib/fs";

interface FileTreeProps {
  entries: VfsEntry[];
  activePath: string;
}

export function FileTree({ entries, activePath }: FileTreeProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    "~": true,
    "~/projects": true,
    "~/notes": true,
  });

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

  const toggleDir = (dir: string) => {
    setExpanded((prev) => ({ ...prev, [dir]: !prev[dir] }));
  };

  const rootFiles = entries.filter((e) => e.dir === "~");
  const projects = entries.filter((e) => e.dir === "~/projects");
  const notes = entries.filter((e) => e.dir === "~/notes");

  const handleLinkClick = (path: string) => {
    window.dispatchEvent(new CustomEvent("workspace:ui-open", { detail: { path } }));
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const renderFile = (entry: VfsEntry, padClass: string) => (
    <a
      key={entry.path}
      href={entry.href}
      data-active={activePath === entry.path ? "true" : "false"}
      onClick={() => handleLinkClick(entry.path)}
      class={`sidebar-file ${padClass}`}
    >
      <span class="truncate">{entry.name}</span>
      <span class={`sidebar-badge sidebar-badge--${entry.type}`}>{entry.type}</span>
    </a>
  );

  return (
    <aside class={`sidebar ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
      <div class="sidebar-header">
        <span>Explorer</span>
        <span class="sidebar-count">{entries.length} files</span>
      </div>

      <nav class="sidebar-tree">
        <button type="button" onClick={() => toggleDir("~")} class="sidebar-dir pl-1.5">
          <span class="text-[10px] text-muted w-3 inline-block">{expanded["~"] ? "▾" : "▸"}</span>
          <span>~/</span>
        </button>

        {expanded["~"] && (
          <>
            {rootFiles.map((entry) => renderFile(entry, "pl-6"))}

            <div class="mt-1">
              <button type="button" onClick={() => toggleDir("~/projects")} class="sidebar-dir pl-4">
                <span class="text-[10px] text-muted w-3 inline-block">
                  {expanded["~/projects"] ? "▾" : "▸"}
                </span>
                <span>projects/</span>
              </button>
              {expanded["~/projects"] && projects.map((entry) => renderFile(entry, "pl-9"))}
            </div>

            <div class="mt-1">
              <button type="button" onClick={() => toggleDir("~/notes")} class="sidebar-dir pl-4">
                <span class="text-[10px] text-muted w-3 inline-block">
                  {expanded["~/notes"] ? "▾" : "▸"}
                </span>
                <span>notes/</span>
              </button>
              {expanded["~/notes"] && notes.map((entry) => renderFile(entry, "pl-9"))}
            </div>
          </>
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
