# web

A personal site: projects and a blog. Built with [Astro](https://astro.build) as static files,
with [Pagefind](https://pagefind.app) for search. No third-party scripts, fonts or analytics.

The design follows [astro-navfolio](https://github.com/dodolalorc/astro-navfolio) (MIT) and shares
its palette with the Balance redesign: a floating pill header, numbered lists, and a writing
heatmap. Fonts are Maple Mono (headings, labels, numbers) and Inter (reading text), both OFL-1.1
and self-hosted. `tools/fonts.py` builds Maple Mono from the pinned upstream release in
`config/fonts.json`, freezing in the glyph variants listed there: a plain `@` and `&`, and an
italic `l` without the looped tail. Ligatures are off, except in code in blog posts, which uses a
second build that keeps them. Emphasis is the accent colour, and italic in headings. Inter
comes from its `@fontsource` package. Tokens are in `src/styles/tokens.css`.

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
| `config/fonts.json`             | The Maple Mono release, glyph variants and characters to ship.          |
| `config/project-covers.json`    | Which project covers are pulled from other repos, and from where.       |
| `tools/sync-covers.mjs`         | Pulls those covers (`pnpm sync:covers`).                                |
| `src/lib/og.ts`                 | Draws the link-preview images served under `/og/`.                      |
| `config/Caddyfile`              | How Caddy serves the build.                                             |
| `config/security-headers.caddy` | The CSP and other headers.                                              |
| `deploy/nix/`                   | The Nix package and NixOS module (to move into nix-packages).           |

## Link previews, sitemap and covers

Every page has an Open Graph image, drawn at build time from the page's title and description
(`src/pages/og/`, using satori and resvg-wasm, so no native binaries). Project pages put the
cover beside the text. The build also writes `sitemap-index.xml` and `robots.txt`, both from
`site.url` in `src/config/site.ts`.

Project covers listed in `config/project-covers.json` come from that project's own repo, which
generates its screenshots. The build never downloads anything (the Nix build has no network), so
the covers are committed, and `config/project-covers.lock.json` records the commit each came
from. To pull them by hand:

```bash
pnpm sync:covers
```

`.github/workflows/sync-covers.yml` runs the same thing daily and commits any change. A project
repo can also trigger it straight after it regenerates its screenshots, with a token that may
dispatch events to this repo:

```bash
gh api repos/Altirix/web/dispatches -f event_type=project-covers
```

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
