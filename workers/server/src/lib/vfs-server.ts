import { buildVfsDirectories, buildVfsTree, type FileType, type VfsEntry, type VfsSnapshot } from "./fs";

const RAW_NOTES = import.meta.glob<string>(
  "../../../../notes/public/**/*.{md,ipynb}",
  {
    query: "?raw",
    import: "default",
    eager: true,
  },
);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function parseFrontmatter(raw: string): {
  title?: string;
  description?: string;
  tags: string[];
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { tags: [], body: raw };

  const fm = match[1];
  const body = match[2];
  const titleMatch = fm.match(/^title:\s*(.+)$/m);
  const descMatch = fm.match(/^description:\s*(.+)$/m);

  const tags: string[] = [];
  const tagBlock = fm.match(/^tag:\s*\r?\n((?:\s*-\s*.+\r?\n?)*)/m);
  if (tagBlock) {
    for (const line of tagBlock[1].split(/\r?\n/)) {
      const item = line.match(/^\s*-\s*(.+)$/);
      if (item) tags.push(item[1].trim().replace(/^["']|["']$/g, ""));
    }
  }

  return {
    title: titleMatch?.[1].trim().replace(/^["']|["']$/g, ""),
    description: descMatch?.[1].trim().replace(/^["']|["']$/g, ""),
    tags,
    body,
  };
}

export function getVfs(): VfsSnapshot {
  const readmeEntry: VfsEntry = {
    path: "~/README.md",
    href: "/",
    slug: "",
    name: "README.md",
    dir: "~",
    type: "md",
    size: "4.8 KB",
    updated: "2026-12-22",
    title: "README.md",
    summary: "Portfolio overview, system identity, and contribution heatmap.",
    tags: ["overview", "fastfetch", "heatmap"],
    searchText:
      "ctlinker portfolio overview fastfetch go typescript c rust zig react bun hono astro cloudflare tailwind",
  };

  const noteEntries: VfsEntry[] = [];

  for (const [key, raw] of Object.entries(RAW_NOTES)) {
    const marker = "/notes/public/";
    const idx = key.indexOf(marker);
    if (idx === -1) continue;

    const relPath = key.slice(idx + marker.length);
    const lastDot = relPath.lastIndexOf(".");
    if (lastDot === -1) continue;

    const ext = relPath.slice(lastDot + 1).toLowerCase() as FileType;
    if (ext !== "md" && ext !== "ipynb") continue;

    const slug = relPath.slice(0, lastDot);
    const lastSlash = relPath.lastIndexOf("/");
    const name = lastSlash === -1 ? relPath : relPath.slice(lastSlash + 1);
    const relDir = lastSlash === -1 ? "" : relPath.slice(0, lastSlash);
    const vfsPath = `~/notes/${relPath}`;
    const vfsDir = relDir ? `~/notes/${relDir}` : "~/notes";

    let title = name.slice(0, -(ext.length + 1));
    let summary = "";
    let tags: string[] = [];
    let bodyText = "";

    if (ext === "md") {
      const parsed = parseFrontmatter(raw);
      title = parsed.title ?? title;
      summary = parsed.description ?? "";
      tags = parsed.tags;
      bodyText = parsed.body.slice(0, 600);
    } else {
      tags = ["jupyter", "notebook"];
      summary = "Jupyter notebook";
      bodyText = raw.slice(0, 600);
    }

    noteEntries.push({
      path: vfsPath,
      href: `/notes/${slug}`,
      slug,
      name,
      dir: vfsDir,
      type: ext,
      size: formatBytes(new TextEncoder().encode(raw).length),
      updated: "2026-12-22",
      title,
      summary,
      tags,
      searchText: `${vfsPath} ${title} ${summary} ${tags.join(" ")} ${bodyText}`.toLowerCase(),
    });
  }

  noteEntries.sort((a, b) => a.path.localeCompare(b.path));

  const entries = [readmeEntry, ...noteEntries];
  return {
    entries,
    directories: buildVfsDirectories(entries),
    tree: buildVfsTree(entries),
  };
}
