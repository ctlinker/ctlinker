export type FileType = "md" | "ipynb";

export interface VfsEntry {
  path: string;
  href: string;
  slug: string;
  name: string;
  dir: string;
  type: FileType;
  size: string;
  updated: string;
  title: string;
  summary: string;
  tags: string[];
  searchText: string;
}

export interface VfsNode {
  kind: "dir" | "file";
  name: string;
  path: string;
  entry?: VfsEntry;
  children?: VfsNode[];
}

export interface VfsSnapshot {
  entries: VfsEntry[];
  directories: Record<string, string[]>;
  tree: VfsNode;
}

export function matchesQuery(entry: VfsEntry, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  if (q.startsWith("#")) {
    const tagQuery = q.slice(1);
    if (!tagQuery) return entry.tags.length > 0;
    return entry.tags.some((tag) => tag.toLowerCase().includes(tagQuery));
  }

  return entry.searchText.includes(q);
}

export function buildVfsDirectories(entries: VfsEntry[]): Record<string, string[]> {
  const dirs = new Map<string, Set<string>>();
  const ensureDir = (dirPath: string) => {
    if (!dirs.has(dirPath)) dirs.set(dirPath, new Set());
    return dirs.get(dirPath)!;
  };

  ensureDir("~");

  for (const entry of entries) {
    ensureDir(entry.dir).add(entry.name);

    const parts = entry.dir.split("/");
    for (let i = 1; i < parts.length; i++) {
      const parent = parts.slice(0, i).join("/");
      const childName = `${parts[i]}/`;
      ensureDir(parent).add(childName);
      ensureDir(parts.slice(0, i + 1).join("/"));
    }
  }

  const out: Record<string, string[]> = {};
  for (const [dir, items] of dirs.entries()) {
    out[dir] = Array.from(items).sort((a, b) => {
      const aIsDir = a.endsWith("/");
      const bIsDir = b.endsWith("/");
      if (aIsDir !== bIsDir) return aIsDir ? -1 : 1;
      return a.localeCompare(b);
    });
  }
  return out;
}

export function buildVfsTree(entries: VfsEntry[]): VfsNode {
  const root: VfsNode = { kind: "dir", name: "~/", path: "~", children: [] };

  for (const entry of entries) {
    const relParts = entry.path.replace(/^~\//, "").split("/");
    let current = root;

    for (let i = 0; i < relParts.length - 1; i++) {
      const part = relParts[i];
      const dirPath = `${current.path}/${part}`;
      let next = current.children!.find((n) => n.kind === "dir" && n.name === `${part}/`);
      if (!next) {
        next = { kind: "dir", name: `${part}/`, path: dirPath, children: [] };
        current.children!.push(next);
      }
      current = next;
    }

    current.children!.push({
      kind: "file",
      name: entry.name,
      path: entry.path,
      entry,
    });
  }

  const sortNode = (node: VfsNode) => {
    if (!node.children) return;
    node.children.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) sortNode(child);
  };
  sortNode(root);

  return root;
}
