// One link preview image per page that sets one: /og/<slug>.png. Base.astro points og:image here.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, getProjects } from '../../lib/posts';
import { renderOg, type OgCard } from '../../lib/og';
import { site } from '../../config/site';

export const getStaticPaths = (async () => {
  const pages: { slug: string; card: OgCard }[] = [
    {
      slug: 'site',
      card: { eyebrow: 'Projects and writing', title: site.name, description: site.description },
    },
    {
      slug: 'blog',
      card: { eyebrow: 'Notebook', title: 'Blog', description: 'Notes from building things.' },
    },
    {
      slug: 'projects',
      card: {
        eyebrow: 'Project shelf',
        title: 'Projects',
        description: 'Small tools I build, run and use myself.',
      },
    },
  ];
  for (const post of await getPosts()) {
    pages.push({
      slug: `blog/${post.id}`,
      card: { eyebrow: 'Blog', title: post.data.title, description: post.data.description },
    });
  }
  for (const project of await getProjects()) {
    pages.push({
      slug: `projects/${project.id}`,
      card: {
        eyebrow: 'Project',
        title: project.data.title,
        description: project.data.summary,
        image: {
          path: project.data.cover,
          width: project.data.coverWidth,
          height: project.data.coverHeight,
        },
      },
    });
  }
  return pages.map(({ slug, card }) => ({ params: { slug }, props: { card } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg((props as { card: OgCard }).card);
  // A copy typed as Uint8Array<ArrayBuffer>, which Response accepts.
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
