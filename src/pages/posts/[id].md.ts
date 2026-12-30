import type { APIRoute, GetStaticPaths } from 'astro';
import { getSortedPosts, type Post } from '../../utils/posts';
import { readRawPostMarkdown } from '../../utils/posts-raw';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getSortedPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
};

export const GET: APIRoute<{ post: Post }> = async ({ props }) => {
  const content = await readRawPostMarkdown(props.post);
  return new Response(content, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  });
};
