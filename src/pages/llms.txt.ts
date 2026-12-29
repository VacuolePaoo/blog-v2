import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPostUrl, getSortedPosts } from '../utils/posts';

export const prerender = true;

export const GET: APIRoute = async (context) => {
  const origin = (context.site ?? new URL(site.url)).origin;
  const posts = await getSortedPosts();
  const urls = [`${origin}/about/`, ...posts.map((post) => `${origin}${getPostUrl(post)}`)];
  return new Response(`${urls.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
