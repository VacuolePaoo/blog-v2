import type { APIRoute, GetStaticPaths } from 'astro';
import { getSortedPosts, type Post } from '../../utils/posts';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getSortedPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
};

export const GET: APIRoute<{ post: Post }> = ({ props }) => {
  const { post } = props;
  const fmLines = [
    '---',
    `title: ${JSON.stringify(post.data.title)}`,
    `published: ${post.data.published.toISOString().slice(0, 10)}`,
    ...(post.data.updated ? [`updated: ${post.data.updated.toISOString().slice(0, 10)}`] : []),
    ...(post.data.category ? [`category: ${JSON.stringify(post.data.category)}`] : []),
    ...(post.data.tags.length ? [`tags: ${JSON.stringify(post.data.tags)}`] : []),
    '---',
    '',
  ];
  return new Response(`${fmLines.join('\n')}${(post.body ?? '').trim()}\n`, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  });
};
