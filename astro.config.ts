import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/config/site';

export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  // sitemap-index.xml for search engines; robots.txt (src/pages/robots.txt.ts) points to it.
  // The 404 and search pages are not content, so they stay out.
  integrations: [sitemap({ filter: (page) => !/\/(404|search)\/$/.test(page) })],
  build: {
    format: 'directory',
    // The CSP (config/security-headers.caddy) has style-src 'self' with no 'unsafe-inline',
    // so every stylesheet must be a file.
    inlineStylesheets: 'never',
  },
  image: {
    // Images are served as they are from public/. No sharp at build time, which keeps the
    // Nix build simple.
    service: { entrypoint: 'astro/assets/services/noop' },
  },
  markdown: {
    // Prism marks code with classes (styled in src/styles/code.css). Shiki writes style=""
    // attributes, which the CSP blocks.
    syntaxHighlight: 'prism',
  },
  vite: {
    build: {
      // Astro inlines small scripts into the HTML. The CSP has no 'unsafe-inline', so every
      // script must stay a file.
      assetsInlineLimit: 0,
    },
  },
  devToolbar: { enabled: false },
});
