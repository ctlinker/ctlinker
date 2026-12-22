import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const notes = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "../../notes/public",
  }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    tag: z.array(z.string()).optional().default([]),
  }),
});

export const collections = { notes };
