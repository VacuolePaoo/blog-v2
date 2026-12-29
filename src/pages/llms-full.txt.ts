import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPostMarkdownUrl, getPostUrl, getSortedPosts } from '../utils/posts';

export const prerender = true;

export const GET: APIRoute = async (context) => {
  const origin = (context.site ?? new URL(site.url)).origin;
  const posts = await getSortedPosts();
  const sections = [
    '# Vacuole Blog (Full Content Index)',
    '',
    `Site: ${origin}/`,
    '',
    ...posts.flatMap((post) => [
      `## ${post.data.title}`,
      '',
      `URL: ${origin}${getPostUrl(post)}`,
      `Markdown: ${origin}${getPostMarkdownUrl(post)}`,
      '',
      (post.body ?? '').trim(),
      '',
    ]),
  ];
  return new Response(sections.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
