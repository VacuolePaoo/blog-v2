import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPostMarkdownUrl, getPostUrl, getSortedPosts } from '../utils/posts';

export const prerender = true;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const GET: APIRoute = async (context) => {
  const origin = context.site ?? new URL(site.info.url);
  const posts = await getSortedPosts();
  const selfUrl = new URL('/atom.xml', origin).toString();
  const entries = posts
    .map((post) => {
      const link = new URL(getPostUrl(post), origin).toString();
      const updated = (post.data.updated ?? post.data.published).toISOString();
      const summary = escapeXml(post.data.description || '');
      return `<entry><title>${escapeXml(post.data.title)}</title><id>${link}</id><link href="${link}"/><updated>${updated}</updated><summary>${summary}</summary><link rel="alternate" type="text/markdown" href="${new URL(getPostMarkdownUrl(post), origin)}" /></entry>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><id>${origin}</id><title>${escapeXml(site.info.title)}</title><subtitle>${escapeXml(site.info.subtitle)}</subtitle><updated>${posts[0]?.data.published.toISOString() ?? new Date().toISOString()}</updated><link href="${selfUrl}" rel="self"/><link href="${origin}"/>${entries}</feed>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  });
};
