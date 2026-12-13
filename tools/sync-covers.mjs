// Pulls each project's cover screenshot from the project's own repository, so the site shows
// what the app looks like now without anyone copying files by hand.
//
//   node tools/sync-covers.mjs          download changed covers, update sizes and the lock file
//   node tools/sync-covers.mjs --check  change nothing; exit 1 if a cover is out of date
//
// Sources are in config/project-covers.json. Each run resolves `ref` to a commit, downloads
// the file at that commit, and writes public/projects/<project>/cover.png, the cover size in
// src/content/projects/<project>.md, and config/project-covers.lock.json. The build itself
// never downloads anything: the Nix build has no network, and a deploy should not depend on
// another site being up. Set GITHUB_TOKEN for a higher API rate limit (CI does).
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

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

/** Width and height from a PNG's IHDR chunk. */
function pngSize(buf) {
  const signature = '89504e470d0a1a0a';
  if (
    buf.subarray(0, 8).toString('hex') !== signature ||
    buf.toString('ascii', 12, 16) !== 'IHDR'
  ) {
    throw new Error('not a PNG file');
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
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
  const image = Buffer.from(
    await (await get(`https://raw.githubusercontent.com/${repo}/${commit}/${path}`)).arrayBuffer(),
  );
  const { width, height } = pngSize(image);
  const hash = sha256(image);

  const coverPath = join(root, 'public/projects', project, 'cover.png');
  const current = await readOr(coverPath, null);
  const changed = !current || sha256(current) !== hash;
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
