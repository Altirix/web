// The blog's RSS feed: titles, summaries and links, newest first.
import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';
import { site } from '../config/site';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const text = (value: string) => value.replace(/[&<>]/g, (c) => ESCAPES[c]);

export const GET: APIRoute = async () => {
  const url = (path: string) => text(new URL(path, site.url).href);
  const items = (await getPosts()).map(
    ({ id, data }) => `    <item>
      <title>${text(data.title)}</title>
      <link>${url(`/blog/${id}/`)}</link>
      <guid>${url(`/blog/${id}/`)}</guid>
      <description>${text(data.description)}</description>
      <pubDate>${data.pubDate.toUTCString()}</pubDate>
    </item>
`,
  );
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${text(site.name)}</title>
    <link>${url('/')}</link>
    <atom:link href="${url('/rss.xml')}" rel="self" type="application/rss+xml"/>
    <description>${text(site.description)}</description>
    <language>${site.lang}</language>
${items.join('')}  </channel>
</rss>
`;
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
