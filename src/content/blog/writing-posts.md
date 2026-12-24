---
title: How posts on this site work
description: A placeholder post that shows headings, code, tags and the table of contents.
pubDate: 2026-12-10
tags: [meta, astro]
draft: true
---

A placeholder post with enough headings to show the table of contents. Replace or delete it.

## Frontmatter

Every post starts with frontmatter. `src/content.config.ts` checks it at build time, so a typo
fails the build instead of the page.

```yaml
title: How posts on this site work
description: One line for lists and search results.
pubDate: 2026-12-10
tags: [meta, astro]
```

## Tags

Tags are lowercase words joined by hyphens. Each one gets a page under `/blog/tags/`.

## Reading time and contents

The reading time counts the words in the post. A post with three or more second- and
third-level headings gets a table of contents. Both numbers are set in `src/config/site.ts`.

### Search

The search page uses Pagefind. The index is built after the site, so search works in
`pnpm preview` and in production, but not in `pnpm dev`.
