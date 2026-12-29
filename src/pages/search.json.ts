import { insertMultiple, save } from '@orama/orama';
import type { APIRoute } from 'astro';
import { getExcerpt, getPlainText, getPostUrl, getSortedPosts } from '../utils/posts';
import { createSearchIndex } from '../utils/search';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  const db = createSearchIndex();
  await insertMultiple(
    db,
    posts.map((post) => ({
      id: post.id,
      title: post.data.title,
      url: getPostUrl(post),
      description: getExcerpt(post),
      category: post.data.category || '未分类',
      tags: post.data.tags.join(' '),
      body: getPlainText(post.body ?? '').slice(0, 4000),
    })),
  );
  const data = save(db);
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
