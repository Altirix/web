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

/** Published projects by `order`, then title. Drafts are included in `astro dev` only. */
export async function getProjects(): Promise<Project[]> {
  const projects = await getCollection(
    'projects',
    (project) => import.meta.env.DEV || !project.data.draft,
  );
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
