import type { APIRoute } from 'astro';
import { getSortedPosts } from '../utils/posts';
import { readRawPostMarkdown } from '../utils/posts-raw';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  const rawPosts = await Promise.all(
    posts.map(async (post) => (await readRawPostMarkdown(post)).trim()),
  );
  const content = rawPosts.filter(Boolean).join('\n\n');
  return new Response(`${content}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
