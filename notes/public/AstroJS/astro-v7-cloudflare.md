---
title: Setup Astro v7 with Cloudflare
description: How to set up AstroJS v7 with Cloudflare
tag:
  - astrojs
  - astro@v7
  - cloudflare@v15
---

# Astro@v7

## Init

Initialize the Cloudflare project with `cf` or `bunx cf`:

```bash
bunx cf init .
```

Add the Astro framework to the project:

```bash
bun add astro
```

Add the Cloudflare integration:

```bash
bunx astro add cloudflare
```

## Configuration

### `tsconfig.json`

```jsonc
{
  // ...
  "extends": "astro/tsconfigs/base",
  // ...
}
```

### `astro.config.ts`

Add the Cloudflare integration:

```typescript
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
});
```

### `cloudflare.config.ts`

Change the default Cloudflare entrypoint to Astro's Cloudflare integration (`@astrojs/cloudflare/entrypoints/server`):

```typescript
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "@astrojs/cloudflare/entrypoints/server" with {
  type: "cf-worker",
};

export default defineConfig({
  worker: {
    // ...
    entrypoint,
    // ...
  },
});
```

## Tidy Up

### `package.json`

```jsonc
{
  // ...
  "scripts": {
    "dev": "astro dev",
    "build": "astro build && cf build",
    "preview": "astro preview",
    "deploy": "bun run build && cf deploy",
    "astro": "astro",
    "cf": "cf"
  }
  // ...
}
```

### `.gitignore`

:::copy{.gitignore}
.astro/
dist/
node_modules/
.cloudflare
.wrangler
:::

### Hello World

Remove the initial `src/index.ts` left over from `cf init`, and create a new page:

:::copy{src/pages/index.astro}
```astro
<div>Hello World</div>
```
:::

## Build

```bash
bun run dev
bun run build
```
