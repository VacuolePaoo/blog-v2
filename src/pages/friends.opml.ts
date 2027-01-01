import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getFriendLinks } from '../utils/friends';

export const prerender = true;

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export const GET: APIRoute = async () => {
  const outlines = getFriendLinks()
    .filter((link) => link.feed)
    .map(
      (link) =>
        `    <outline type="rss" text="${escapeAttr(link.name)}" title="${escapeAttr(link.name)}" xmlUrl="${escapeAttr(link.feed ?? '')}" htmlUrl="${escapeAttr(link.url)}"/>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>${escapeAttr(site.info.name)} 友链聚合订阅</title></head><body>\n${outlines}\n</body></opml>`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'text/x-opml; charset=utf-8',
      'Content-Disposition': 'attachment; filename="vacuole-friends.opml"',
    },
  });
};
