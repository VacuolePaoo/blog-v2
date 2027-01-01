import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getSortedPosts } from '../utils/posts';
import { getAbsoluteUrl, getPostUrl } from '../utils/url';

export const prerender = true;

const escapeLabel = (text: string) => text.replace(/[[\]]/g, '\\$&');

export const GET: APIRoute = async (context) => {
  const origin = context.site ?? new URL(site.info.url);
  const posts = await getSortedPosts();
  const lines = posts.map(
    (post) => `- [${escapeLabel(post.data.title)}](${getAbsoluteUrl(getPostUrl(post), origin)})`,
  );
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
