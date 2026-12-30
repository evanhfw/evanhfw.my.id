import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    lang: z.string().optional(),
    excerpt: z.string(),
    date: z.coerce.date(),
    category: z.enum(["cv", "apps", "homelab"]),
    tags: z.array(z.string()).default([]),
    readTime: z.string().default("3 min read"),
    coverImage: z.string().optional(),
    coverVideo: z.string().optional(),
    coverCaptions: z.string().optional(),
    coverCaption: z.string().optional(),
    projectId: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
