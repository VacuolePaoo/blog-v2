import type { APIRoute } from 'astro';
import { parse } from 'yaml';
import { site } from '../config/site';
import rawFriends from '../data/friends.yaml?raw';
import type { FriendsData } from '../utils/friends';

export const prerender = true;

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export const GET: APIRoute = async () => {
  const data = parse(rawFriends) as FriendsData;
  const outlines = data.categories
    .flatMap((c) => c.links)
    .filter((l) => l.feed)
    .map(
      (l) =>
        `    <outline type="rss" text="${escapeAttr(l.name)}" title="${escapeAttr(l.name)}" xmlUrl="${escapeAttr(l.feed ?? '')}" htmlUrl="${escapeAttr(l.url)}"/>`,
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
