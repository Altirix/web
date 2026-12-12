// Fails when a built page has something the CSP (config/security-headers.caddy) would block:
// an inline <script> body, a <style> element, a style="" attribute, an inline event handler,
// or a script, stylesheet or image from another origin. Run after `pnpm build`.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');

const rules = [
  ['inline <script> body', /<script(?![^>]*\bsrc=)[^>]*>\s*\S/gi],
  ['<style> element', /<style[\s>]/gi],
  ['style="" attribute', /\sstyle=["']/gi],
  ['inline event handler', /\son[a-z]+=["']/gi],
  ['script from another origin', /<script[^>]*\bsrc=["'](?:https?:)?\/\//gi],
  [
    'stylesheet from another origin',
    /<link[^>]*rel=["']stylesheet["'][^>]*href=["'](?:https?:)?\/\//gi,
  ],
  ['image from another origin', /<img[^>]*\bsrc=["'](?:https?:)?\/\//gi],
];

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith('.html')) yield full;
  }
}

let problems = 0;
let pages = 0;
for await (const file of htmlFiles(dist)) {
  pages++;
  const html = await readFile(file, 'utf8');
  for (const [name, pattern] of rules) {
    for (const match of html.matchAll(pattern)) {
      problems++;
      console.error(`${path.relative(dist, file)}: ${name}: ${match[0].slice(0, 80)}`);
    }
  }
}

if (pages === 0) {
  console.error(`No HTML files in ${dist}. Run pnpm build first.`);
  process.exit(1);
}
console.log(`${pages} pages checked, ${problems} problem(s).`);
process.exit(problems === 0 ? 0 : 1);
