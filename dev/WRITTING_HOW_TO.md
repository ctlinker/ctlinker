# Writing Notes — How To

Notes live in `notes/` and are automatically discovered at build time by `workers/server/`.

## Directory Layout

- `notes/public/` — Published notes. Every `.md` (and `.ipynb`) file here automatically appears in:
  - the left **Explorer** tree,
  - the right **TTY** (`ls`, `cd`, `cat`, `grep`),
  - the home page **Public Notes** grid,
  - its own route at `/notes/<relative-path-without-ext>`.
- `notes/draft/` — Work-in-progress notes (not published).
- `notes/private/` — Private notes (not published).
- `notes/config.json` — Tag/category/version reference list.

Subdirectories inside `notes/public/` are supported at any depth, for example:

```text
notes/public/AstroJS/astro-v7-cloudflare.md  ->  ~/notes/AstroJS/astro-v7-cloudflare.md
                                             ->  /notes/AstroJS/astro-v7-cloudflare
```

## Frontmatter

Every `.md` note should start with YAML frontmatter:

```markdown
---
title: Setup Astro v7 with Cloudflare
description: How to set up AstroJS v7 with Cloudflare
tag:
  - astrojs
  - astro@v7
  - cloudflare@v15
---
```

| Field | Required | Purpose |
| --- | --- | --- |
| `title` | Recommended | Shown on home cards and the browser `<title>` (defaults to filename) |
| `description` | Optional | Shown as the summary on home cards and indexed for TTY `grep` |
| `tag` | Optional | Displayed as `#tag` pills in the viewport header and indexed for TTY `grep` |

## Code Blocks

Every fenced code block is automatically wrapped in a copyable compartment with its language shown in the header bar:

````markdown
```bash
bun add astro
```
````

### File Label Directive (`:::copy{path}`)

Use `:::copy{path}` to display a `[FILE]` badge and file path in the header bar alongside the **Copy** button.

**Wrapping a fenced block (preferred — keeps syntax highlighting):**

````markdown
:::copy{src/pages/index.astro}
```astro
<div>Hello World</div>
```
:::
````

**Inline plain-text block (good for dotfiles like `.gitignore`):**

```markdown
:::copy{.gitignore}
.astro/
dist/
node_modules/
:::
```

## Verifying Changes

From `workers/server/`:

```bash
bun run typecheck
bunx cf build
```
