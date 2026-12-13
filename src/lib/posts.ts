import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../config/site';

export type Post = CollectionEntry<'blog'>;
export type Project = CollectionEntry<'projects'>;

/** Published posts, newest first. Drafts are included in `astro dev` only. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (post) => import.meta.env.DEV || !post.data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Every tag with its posts, most used first, then alphabetical. */
export async function getTags(): Promise<{ tag: string; posts: Post[] }[]> {
  const byTag = new Map<string, Post[]>();
  for (const post of await getPosts()) {
    for (const tag of post.data.tags) byTag.set(tag, [...(byTag.get(tag) ?? []), post]);
  }
  return [...byTag]
    .map(([tag, posts]) => ({ tag, posts }))
    .sort((a, b) => b.posts.length - a.posts.length || a.tag.localeCompare(b.tag));
}

/** Projects by `order`, then title. */
export async function getProjects(): Promise<Project[]> {
  const projects = await getCollection('projects');
  return projects.sort(
    (a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title),
  );
}

/** Minutes to read, rounded up, at least 1. */
export function readingMinutes(markdown: string | undefined): number {
  const words = (markdown ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / site.blog.wordsPerMinute));
}

const dateFormat = new Intl.DateTimeFormat(site.lang, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

export interface ActivityDay {
  /** ISO date, YYYY-MM-DD (UTC). */
  date: string;
  count: number;
  /** 0 (none) to 4 (most), for the heatmap colour. */
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * Posts per day for the last `weeks` weeks, as columns of seven days (Monday first), ending
 * with the week of `today`. Days after `today` are left out of the last column.
 */
export function writingActivity(posts: Post[], weeks: number, today = new Date()): ActivityDay[][] {
  const day = 86_400_000;
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const mondayOffset = (new Date(end).getUTCDay() + 6) % 7;
  const start = end - (mondayOffset + (weeks - 1) * 7) * day;

  const counts = new Map<string, number>();
  for (const post of posts) {
    const key = post.data.pubDate.toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const most = Math.max(1, ...counts.values());
  const levelOf = (n: number): ActivityDay['level'] =>
    n === 0 ? 0 : (Math.min(4, Math.max(1, Math.ceil((n / most) * 4))) as ActivityDay['level']);

  const columns: ActivityDay[][] = [];
  for (let t = start; t <= end; t += day) {
    const date = new Date(t).toISOString().slice(0, 10);
    const count = counts.get(date) ?? 0;
    if ((t - start) % (7 * day) === 0) columns.push([]);
    columns[columns.length - 1].push({ date, count, level: levelOf(count) });
  }
  return columns;
}

/** Two digit position, 1 -> "01". */
export function indexLabel(i: number): string {
  return String(i + 1).padStart(2, '0');
}
