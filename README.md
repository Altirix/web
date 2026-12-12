# web

A personal site: projects and a blog. Built with [Astro](https://astro.build) as static files,
with [Pagefind](https://pagefind.app) for search. No third-party scripts, fonts or analytics.

## Run it

```bash
pnpm install
```

```bash
pnpm dev
```

Search needs the Pagefind index, which only a full build makes:

```bash
pnpm build && pnpm preview
```

## Where things are

| Path                            | What it is                                                              |
| ------------------------------- | ----------------------------------------------------------------------- |
| `src/config/site.ts`            | Name, domain, intro, navigation, contact links, home and blog settings. |
| `src/content/blog/`             | Posts, one Markdown file each. The file name is the URL.                |
| `src/content/projects/`         | Projects, one Markdown file each. Covers live in `public/projects/`.    |
| `src/content.config.ts`         | The frontmatter schemas for posts and projects.                         |
| `src/pages/about.md`            | The About page, with the contact links under it.                        |
| `src/styles/tokens.css`         | Colours, type, spacing. Restyle the site here first.                    |
| `src/styles/base.css`           | Element styles and layout primitives.                                   |
| `public/theme.js`               | The light and dark toggle.                                              |
| `config/Caddyfile`              | How Caddy serves the build.                                             |
| `config/security-headers.caddy` | The CSP and other headers.                                              |
| `deploy/nix/`                   | The Nix package and NixOS module (to move into nix-packages).           |

## Content

A post:

```markdown
---
title: A post
description: One line for lists and search results.
pubDate: 2026-12-12
tags: [astro, nix]
draft: false
---
```

A project:

```markdown
---
title: Balance
summary: One line for the card.
cover: /projects/balance/cover.png
coverAlt: What the picture shows.
coverWidth: 780
coverHeight: 1688
tags: [typescript]
repo: https://github.com/Altirix/balance
demo: https://balance.example.com
featured: true
order: 1
---
```

Tags are lowercase words joined by hyphens.

## Content Security Policy

The CSP in `config/security-headers.caddy` has no `'unsafe-inline'`. To keep it that way:

- Scripts and stylesheets stay files. `astro.config.ts` turns off Astro's inlining.
- Code blocks use Prism, which marks tokens with classes. Shiki writes `style` attributes.
- Put no `style=""` attributes or `<script>` bodies in pages. Use a class, or a file in `public/`.
