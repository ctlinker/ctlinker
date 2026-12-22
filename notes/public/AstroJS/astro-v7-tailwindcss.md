---
title: Setup Astro v7 with Tailwind CSS
description: How to set up Tailwind CSS v4 with AstroJS v7
tag:
  - astrojs
  - astro@v7
  - tailwindcss@v4
---

# Astro@v7 + Tailwind CSS

## Install

Add the Tailwind CSS integration with Astro:

```bash
bunx astro add tailwind
```

Or install manually:

```bash
bun add tailwindcss @tailwindcss/vite
```

## Configuration

### `astro.config.ts`

Register the `@tailwindcss/vite` plugin under `vite.plugins`:

```typescript
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  adapter: cloudflare(),
  vite: {
    plugins: [tailwindcss()],
  },
});
```

### `src/styles/global.css`

Import Tailwind CSS:

:::copy{src/styles/global.css}
```css
@import "tailwindcss";
```
:::

### `src/layouts/Layout.astro`

Import `global.css` in your base layout so Tailwind styles are applied across pages:

:::copy{src/layouts/Layout.astro}
```astro
---
import "../styles/global.css";
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Astro</title>
  </head>
  <body>
    <slot />
  </body>
</html>
```
:::

## Usage

Wrap your page content with `Layout`:

:::copy{src/pages/index.astro}
```astro
---
import Layout from "../layouts/Layout.astro";
---

<Layout>
  <h1 class="text-3xl font-bold underline">Hello World</h1>
</Layout>
```
:::
