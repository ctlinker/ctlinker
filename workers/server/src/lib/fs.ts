export type FileType = "md" | "ipynb";

export interface VfsEntry {
  path: string;
  href: string;
  name: string;
  dir: string;
  type: FileType;
  size: string;
  updated: string;
  tags: string[];
  summary: string;
  searchText: string;
}

export const VFS_ENTRIES: VfsEntry[] = [
  {
    path: "~/README.md",
    href: "/",
    name: "README.md",
    dir: "~",
    type: "md",
    size: "4.8 KB",
    updated: "2026-12-22",
    tags: ["overview", "fastfetch", "heatmap"],
    summary: "Portfolio overview, system identity, and contribution heatmap.",
    searchText:
      "ctlinker portfolio overview fastfetch go typescript c rust zig react bun hono astro cloudflare tailwind systems compiler",
  },
  {
    path: "~/projects/livisk.md",
    href: "/projects/livisk",
    name: "livisk.md",
    dir: "~/projects",
    type: "md",
    size: "6.2 KB",
    updated: "2026-12-14",
    tags: ["compiler", "wasm", "peg", "go"],
    summary: "Declarative UI & systems language targeting Wasm/native via Falone PEG.",
    searchText: "livisk systems declarative ui language wasm native falone go peg compiler ast bytecode thinlto",
  },
  {
    path: "~/projects/bory.md",
    href: "/projects/bory",
    name: "bory.md",
    dir: "~/projects",
    type: "md",
    size: "5.1 KB",
    updated: "2026-11-29",
    tags: ["studio", "platform", "abidjan"],
    summary: "Solo software studio behind Eventrip-ABJ and NoStress.",
    searchText: "bory solo software studio commercial platforms eventrip-abj nostress payments cloudflare workers",
  },
  {
    path: "~/projects/monitext.md",
    href: "/projects/monitext",
    name: "monitext.md",
    dir: "~/projects",
    type: "md",
    size: "4.4 KB",
    updated: "2026-12-03",
    tags: ["observability", "logger", "event-bus"],
    summary: "Multi-package observability framework and structured event-bus logger.",
    searchText: "monitext multi-package observability framework event-bus logger structured telemetry",
  },
  {
    path: "~/notes/astro-v7-cloudflare.md",
    href: "/notes/astro-v7-cloudflare",
    name: "astro-v7-cloudflare.md",
    dir: "~/notes",
    type: "md",
    size: "2.1 KB",
    updated: "2026-12-22",
    tags: ["astro@v7", "cloudflare@v15"],
    summary: "How to set up AstroJS v7 with Cloudflare Workers using cf CLI.",
    searchText: "astro v7 cloudflare v15 cf init wrangler tsconfig entrypoint",
  },
  {
    path: "~/notes/astro-v7-tailwindcss.md",
    href: "/notes/astro-v7-tailwindcss",
    name: "astro-v7-tailwindcss.md",
    dir: "~/notes",
    type: "md",
    size: "1.9 KB",
    updated: "2026-12-22",
    tags: ["astro@v7", "tailwindcss@v4"],
    summary: "How to set up Tailwind CSS v4 with AstroJS v7 via Vite plugin.",
    searchText: "astro v7 tailwindcss v4 vite plugin global.css layout",
  },
  {
    path: "~/notes/ppm-compression.ipynb",
    href: "/notes/ppm-compression",
    name: "ppm-compression.ipynb",
    dir: "~/notes",
    type: "ipynb",
    size: "14.2 KB",
    updated: "2026-12-18",
    tags: ["jupyter", "compression", "ppm", "python"],
    summary: "Prediction by Partial Matching & lossless byte-folding experiments.",
    searchText: "ppm compression prediction by partial matching lossless byte-folding entropy arithmetic coding jupyter notebook",
  },
  {
    path: "~/notes/dsa-benchmarks.ipynb",
    href: "/notes/dsa-benchmarks",
    name: "dsa-benchmarks.ipynb",
    dir: "~/notes",
    type: "ipynb",
    size: "18.6 KB",
    updated: "2026-12-10",
    tags: ["jupyter", "algorithms", "benchmarks", "svg"],
    summary: "Empirical sorting benchmarks with complexity curves & memory tables.",
    searchText: "dsa benchmarks sorting algorithms timsort quicksort radix sort heapsort complexity chart jupyter notebook",
  },
];

export const VFS_DIRECTORIES: Record<string, string[]> = {
  "~": ["README.md", "projects/", "notes/"],
  "~/projects": ["livisk.md", "bory.md", "monitext.md"],
  "~/notes": [
    "astro-v7-cloudflare.md",
    "astro-v7-tailwindcss.md",
    "ppm-compression.ipynb",
    "dsa-benchmarks.ipynb",
  ],
};

export function findByPath(path: string): VfsEntry | undefined {
  return VFS_ENTRIES.find((entry) => entry.path === path);
}
