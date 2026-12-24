// Pulls each project's cover screenshot from the project's own repository, so the site shows
// what the app looks like now without anyone copying files by hand.
//
//   node tools/sync-covers.mjs          download changed covers, update sizes and the lock file
//   node tools/sync-covers.mjs --check  change nothing; exit 1 if a cover is out of date
//
// Sources are in config/project-covers.json. Each run resolves `ref` to a commit, downloads
// the file at that commit (PNG, WebP or anything else sharp reads), and writes
// public/projects/<project>/cover.png, the cover size in src/content/projects/<project>.md, and
// config/project-covers.lock.json. The build itself never downloads anything: the Nix build has
// no network, and a deploy should not depend on another site being up. Set GITHUB_TOKEN for a
// higher API rate limit (CI does).
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const configPath = join(root, 'config/project-covers.json');
const lockPath = join(root, 'config/project-covers.lock.json');
const check = process.argv.includes('--check');

const headers = { 'User-Agent': 'web-cover-sync' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(url, accept) {
  const res = await fetch(url, { headers: { ...headers, ...(accept && { Accept: accept }) } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

/** The picture as a PNG, which is what the link previews can draw (src/lib/og.ts). */
async function toPng(source) {
  const { format } = await sharp(source).metadata();
  const image = format === 'png' ? source : await sharp(source).png().toBuffer();
  const { width, height } = await sharp(image).metadata();
  return { image, width, height };
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const readOr = (path, fallback) => readFile(path).catch(() => fallback);

const { covers } = JSON.parse(await readFile(configPath, 'utf8'));
const lock = JSON.parse(await readOr(lockPath, '{}'));
let stale = 0;

for (const { project, repo, ref, path } of covers) {
  const commit = (
    await (
      await get(`https://api.github.com/repos/${repo}/commits/${ref}`, 'application/vnd.github.sha')
    ).text()
  ).trim();
  const source = Buffer.from(
    await (await get(`https://raw.githubusercontent.com/${repo}/${commit}/${path}`)).arrayBuffer(),
  );
  const { image, width, height } = await toPng(source);
  // Hash the source, not the PNG: another sharp version may write other bytes for the same picture.
  const hash = sha256(source);

  const coverPath = join(root, 'public/projects', project, 'cover.png');
  const current = await readOr(coverPath, null);
  const changed = !current || lock[project]?.sha256 !== hash;
  console.log(
    `${project}: ${repo}@${commit.slice(0, 7)} ${path} ${width}x${height} ${changed ? 'CHANGED' : 'up to date'}`,
  );
  if (!changed && lock[project]?.commit === commit) continue;
  if (changed) stale++;
  if (check) continue;

  if (changed) {
    await mkdir(dirname(coverPath), { recursive: true });
    await writeFile(coverPath, image);
    const mdPath = join(root, 'src/content/projects', `${project}.md`);
    const md = await readFile(mdPath, 'utf8');
    await writeFile(
      mdPath,
      md
        .replace(/^coverWidth: \d+$/m, `coverWidth: ${width}`)
        .replace(/^coverHeight: \d+$/m, `coverHeight: ${height}`),
    );
  }
  lock[project] = { repo, ref, path, commit, sha256: hash, width, height };
}

if (!check) await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
if (check && stale) {
  console.error(`${stale} cover(s) out of date: run pnpm sync:covers`);
  process.exit(1);
}
