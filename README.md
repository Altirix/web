# web

A personal site: projects and a blog. Built with [Astro](https://astro.build) as static files,
with [Pagefind](https://pagefind.app) for search. No third-party scripts, fonts or analytics.

The design follows [AstroPaper](https://github.com/satnaing/astro-paper) (MIT): a single column,
plain lists and thin rules, on warm paper by day and charcoal by night. It borrows the look only, not
the theme's code. Fonts are JetBrains Mono (headings, navigation, code) and Inter (reading text),
both OFL-1.1 and self-hosted from their `@fontsource` packages. JetBrains Mono joins symbols such as
`=>` and `!=` into one glyph; that is on for code in blog posts and off everywhere else. Emphasis is
the accent colour, since neither font ships an italic. Tokens are in `src/styles/tokens.css`.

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
| `public/width.js`               | The page width slider.                                                  |
| `config/project-covers.json`    | Which project covers are pulled from other repos, and from where.       |
| `tools/sync-covers.mjs`         | Pulls those covers (`pnpm sync:covers`).                                |
| `src/lib/og.ts`                 | Draws the link-preview images served under `/og/`.                      |
| `.github/workflows/publish.yml` | Builds the site on each push and puts it on the `built` branch.         |
| `config/Caddyfile`              | How Caddy serves the build.                                             |
| `config/security-headers.caddy` | The CSP and other headers.                                              |

## Link previews, feed, sitemap and covers

Every page has an Open Graph image, drawn at build time from the page's title and description
(`src/pages/og/`, using satori and resvg-wasm, so no native binaries). Project pages put the
cover beside the text. The build also writes `rss.xml`, `sitemap-index.xml` and `robots.txt`, all from
`site.url` in `src/config/site.ts`.

Project covers listed in `config/project-covers.json` come from that project's own repo, which
generates its screenshots. A WebP is saved as a PNG, which the link previews need. The build never
downloads anything (the Nix build has no network), so the covers are committed, and
`config/project-covers.lock.json` records the commit each came from. To pull them by hand:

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
featured: false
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
draft: false
featured: true
order: 1
---
```

`draft: true` keeps a post or a project out of the build. It still shows in `pnpm dev`. For now the
site is a dummy: Project A, B and C and one article. Balance and the post about writing posts are
drafts.

Tags are lowercase words joined by hyphens. A post with `featured: true` moves to a Featured section
at the top of the home page, which only shows when there is one.

## Content Security Policy

The CSP in `config/security-headers.caddy` has no `'unsafe-inline'`. To keep it that way:

- Scripts and stylesheets stay files. `astro.config.ts` turns off Astro's inlining.
- Code blocks use Prism, which marks tokens with classes. Shiki writes `style` attributes.
- Put no `style=""` attributes or `<script>` bodies in pages. Use a class, or a file in `public/`.

## Publishing

A push to the default branch is all it takes to change the site:

1. `.github/workflows/publish.yml` builds the site and checks it. A typo in the frontmatter fails here, and the site
   stays as it was.
2. `tools/publish.sh` puts the built files on the `built` branch, always as a single commit.
3. The server checks that branch every minute and switches to the new files.

The server's side is in [Altirix/nix-config](https://github.com/Altirix/nix-config) (`modules/services/blog`). It takes
`config/` from this repo as its flake.lock pins it, so a change to the Caddyfile or the security headers does need a
deploy there.
