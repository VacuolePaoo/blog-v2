import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPostUrl, getSortedPosts } from '../utils/posts';

export const prerender = true;

const escapeLabel = (text: string) => text.replace(/[[\]]/g, '\\$&');

export const GET: APIRoute = async (context) => {
  const origin = (context.site ?? new URL(site.info.url)).origin;
  const posts = await getSortedPosts();
  const lines = posts.map(
    (post) => `- [${escapeLabel(post.data.title)}](${origin}${getPostUrl(post)})`,
  );
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
