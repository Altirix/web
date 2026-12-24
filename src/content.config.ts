import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Tags are lowercase words joined by hyphens, so the tag is also its URL segment.
const tag = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Tags are lowercase-kebab-case');

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(tag).default([]),
    /** Drafts build in `astro dev` only. */
    draft: z.boolean().default(false),
    /** Listed first on the home page, under Featured. */
    featured: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    /** One line for cards. */
    summary: z.string(),
    /** Path under public/, for example /projects/balance/cover.png. */
    cover: z.string().startsWith('/'),
    coverAlt: z.string(),
    coverWidth: z.number().int().positive(),
    coverHeight: z.number().int().positive(),
    tags: z.array(tag).default([]),
    repo: z.url().optional(),
    demo: z.url().optional(),
    /** Drafts build in `astro dev` only. */
    draft: z.boolean().default(false),
    /** Shown on the home page. */
    featured: z.boolean().default(false),
    /** Lower comes first. */
    order: z.number().int().default(100),
  }),
});

export const collections = { blog, projects };
